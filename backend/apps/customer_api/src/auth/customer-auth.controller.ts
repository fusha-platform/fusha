import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { IssuedSession, MfaChallengeIssued } from '../../../../packages/modules/identity';
import { AuthenticationService, secondFactorOf } from '../../../../packages/modules/identity';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import { Public } from '../../../../packages/shared/src/auth/public.decorator';
import { CustomerAppleSignInRequest } from './dto/customer-apple-sign-in-request.dto';
import { CustomerAuthSession } from './dto/customer-auth-session.dto';
import { CustomerEmailTokenRequest } from './dto/customer-email-token-request.dto';
import { CustomerGoogleSignInRequest } from './dto/customer-google-sign-in-request.dto';
import { CustomerMfaChallenge } from './dto/customer-mfa-challenge.dto';
import { CustomerMfaVerifyRequest } from './dto/customer-mfa-verify-request.dto';
import { CustomerPasswordResetConfirmRequest } from './dto/customer-password-reset-confirm-request.dto';
import { CustomerPasswordResetRequest } from './dto/customer-password-reset-request.dto';
import { CustomerPasswordSignInRequest } from './dto/customer-password-sign-in-request.dto';
import { CustomerProfile } from './dto/customer-profile.dto';
import { CustomerRefreshRequest } from './dto/customer-refresh-request.dto';
import { CustomerSignUpRequest } from './dto/customer-sign-up-request.dto';

const SURFACE = 'customer';

/** Email language from Accept-Language: Arabic when preferred first, otherwise English. */
const localeOf = (acceptLanguage: string | undefined): 'ar' | 'en' =>
  acceptLanguage?.trim().toLowerCase().startsWith('ar') ? 'ar' : 'en';

const toSession = (session: IssuedSession): CustomerAuthSession => ({
  accessToken: session.accessToken,
  tokenType: 'Bearer',
  expiresIn: session.expiresIn,
  refreshToken: session.refreshToken,
});

/**
 * Customer API authentication (contract: contracts/openapi/v1/customer/paths/auth.yaml).
 * The refresh token travels in request and response bodies only: this surface never sets or reads
 * a cookie (R-05). Use cases live in the identity module; this controller maps HTTP only.
 */
@ApiTags('auth')
@Controller()
export class CustomerAuthController {
  public constructor(private readonly auth: AuthenticationService) {}

  @Public()
  @Post('auth/sign-up')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    operationId: 'signUpWithPassword',
    summary: 'Create a Customer account with email and password',
  })
  @ApiAcceptedResponse()
  public async signUp(
    @Body() body: CustomerSignUpRequest,
    @Headers('accept-language') acceptLanguage?: string,
  ): Promise<void> {
    await this.auth.signUp({
      ...body,
      locale: localeOf(acceptLanguage),
      emailSurface: SURFACE,
    });
  }

  @Public()
  @Post('auth/sign-in')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'signInWithPassword', summary: 'Sign in with email and password' })
  @ApiOkResponse({ type: CustomerAuthSession })
  public async signIn(
    @Body() body: CustomerPasswordSignInRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CustomerAuthSession | CustomerMfaChallenge> {
    return this.respond(response, await this.auth.signInWithPassword(body, SURFACE));
  }

  @Public()
  @Post('auth/google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'signInWithGoogle', summary: 'Sign in with a Google ID token' })
  @ApiOkResponse({ type: CustomerAuthSession })
  public async signInWithGoogle(
    @Body() body: CustomerGoogleSignInRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CustomerAuthSession | CustomerMfaChallenge> {
    return this.respond(response, await this.auth.signInWithGoogle(body.idToken, SURFACE));
  }

  @Public()
  @Post('auth/apple')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'signInWithApple', summary: 'Sign in with an Apple identity token' })
  @ApiOkResponse({ type: CustomerAuthSession })
  public async signInWithApple(
    @Body() body: CustomerAppleSignInRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CustomerAuthSession | CustomerMfaChallenge> {
    return this.respond(response, await this.auth.signInWithApple(body, SURFACE));
  }

  @Public()
  @Post('auth/mfa/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'verifyMfaChallenge',
    summary: 'Complete sign-in with a second factor',
  })
  @ApiOkResponse({ type: CustomerAuthSession })
  public async verifyMfaChallenge(
    @Body() body: CustomerMfaVerifyRequest,
  ): Promise<CustomerAuthSession> {
    return toSession(
      await this.auth.completeMfaChallenge(body.challengeToken, SURFACE, secondFactorOf(body)),
    );
  }

  @Public()
  @Post('auth/refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'refreshSession', summary: 'Rotate the refresh token' })
  @ApiOkResponse({ type: CustomerAuthSession })
  public async refresh(@Body() body: CustomerRefreshRequest): Promise<CustomerAuthSession> {
    return toSession(await this.auth.refresh(body.refreshToken, SURFACE));
  }

  @Public()
  @Post('auth/sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'signOut',
    summary: 'Revoke the session of a refresh token',
  })
  @ApiNoContentResponse()
  public async signOut(@Body() body: CustomerRefreshRequest): Promise<void> {
    await this.auth.signOut(body.refreshToken, SURFACE);
  }

  @Post('auth/sign-out-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'signOutAllSessions',
    summary: 'Revoke every session of the account',
  })
  @ApiNoContentResponse()
  public async signOutAll(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<void> {
    await this.auth.signOutEverywhere(principal.userId);
  }

  @Public()
  @Post('auth/email-verification/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'confirmEmailVerification', summary: 'Verify the account email' })
  @ApiNoContentResponse()
  public async confirmEmailVerification(@Body() body: CustomerEmailTokenRequest): Promise<void> {
    await this.auth.confirmEmailVerification(body.token);
  }

  @Post('auth/email-verification/resend')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'resendEmailVerification',
    summary: 'Send a new verification email',
  })
  @ApiAcceptedResponse()
  public async resendEmailVerification(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Headers('accept-language') acceptLanguage?: string,
  ): Promise<void> {
    await this.auth.resendEmailVerification(principal.userId, localeOf(acceptLanguage), SURFACE);
  }

  @Public()
  @Post('auth/password-reset/request')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ operationId: 'requestPasswordReset', summary: 'Email a password-reset link' })
  @ApiAcceptedResponse()
  public async requestPasswordReset(
    @Body() body: CustomerPasswordResetRequest,
    @Headers('accept-language') acceptLanguage?: string,
  ): Promise<void> {
    await this.auth.requestPasswordReset(body.email, localeOf(acceptLanguage), SURFACE);
  }

  @Public()
  @Post('auth/password-reset/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'confirmPasswordReset',
    summary: 'Set a new password with a reset token',
  })
  @ApiNoContentResponse()
  public async confirmPasswordReset(
    @Body() body: CustomerPasswordResetConfirmRequest,
  ): Promise<void> {
    await this.auth.confirmPasswordReset(body.token, body.newPassword);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getCurrentUser', summary: "The authenticated customer's profile" })
  @ApiOkResponse({ type: CustomerProfile })
  public async me(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<CustomerProfile> {
    const user = await this.auth.currentUser(principal.userId);
    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      ...(user.displayName ? { displayName: user.displayName } : {}),
      accountStatus: user.accountStatus,
    };
  }

  /** A first factor that needs MFA answers 202 with the challenge: no session yet. */
  private respond(
    response: Response,
    result: IssuedSession | MfaChallengeIssued,
  ): CustomerAuthSession | CustomerMfaChallenge {
    if ('challengeToken' in result) {
      response.status(HttpStatus.ACCEPTED);
      return { challengeToken: result.challengeToken, expiresIn: result.expiresIn };
    }
    return toSession(result);
  }
}
