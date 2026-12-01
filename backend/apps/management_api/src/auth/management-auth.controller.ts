import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiCookieAuth,
  ApiHeader,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { IssuedSession, MfaChallengeIssued } from '../../../../packages/modules/identity';
import { AuthenticationService, IdentityErrors } from '../../../../packages/modules/identity';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import { Public } from '../../../../packages/shared/src/auth/public.decorator';
import { CurrentUser } from './dto/current-user.dto';
import { EmailTokenRequest } from './dto/email-token-request.dto';
import { GoogleSignInRequest } from './dto/google-sign-in-request.dto';
import { ManagementAuthSession } from './dto/management-auth-session.dto';
import { PasswordResetConfirmRequest } from './dto/password-reset-confirm-request.dto';
import { PasswordResetRequest } from './dto/password-reset-request.dto';
import { PasswordSignInRequest } from './dto/password-sign-in-request.dto';
import { MfaChallengeVerifyRequest } from './dto/mfa-challenge-verify-request.dto';
import { SignUpRequest } from './dto/sign-up-request.dto';
import { secondFactorOf } from '../me/second-factor';
import { CSRF_HEADER, ManagementCsrfGuard, REFRESH_COOKIE, RefreshCookie } from './refresh-cookie';

const SURFACE = 'management';
const CsrfHeaderDoc = ApiHeader({ name: CSRF_HEADER, required: true, enum: ['1'] });

/** Email language from Accept-Language: Arabic when preferred first, otherwise English. */
const localeOf = (acceptLanguage: string | undefined): 'ar' | 'en' =>
  acceptLanguage?.trim().toLowerCase().startsWith('ar') ? 'ar' : 'en';

/**
 * Management API authentication (contract: contracts/openapi/v1/management/paths/auth.yaml).
 * The refresh token is only ever the HttpOnly cookie; it never appears in a response body (R-05).
 * Use cases live in the identity module; this controller only maps HTTP and the cookie transport.
 */
@ApiTags('auth')
@Controller()
export class ManagementAuthController {
  public constructor(
    private readonly auth: AuthenticationService,
    private readonly cookie: RefreshCookie,
  ) {}

  @Public()
  @Post('auth/sign-up')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    operationId: 'signUpWithPassword',
    summary: 'Create an account with email and password',
  })
  @ApiAcceptedResponse()
  public async signUp(
    @Body() body: SignUpRequest,
    @Headers('accept-language') acceptLanguage?: string,
  ): Promise<void> {
    await this.auth.signUp({ ...body, locale: localeOf(acceptLanguage) });
  }

  @Public()
  @UseGuards(ManagementCsrfGuard)
  @Post('auth/sign-in')
  @HttpCode(HttpStatus.OK)
  @CsrfHeaderDoc
  @ApiOperation({ operationId: 'signInWithPassword', summary: 'Sign in with email and password' })
  @ApiOkResponse({ type: ManagementAuthSession })
  public async signIn(
    @Body() body: PasswordSignInRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ManagementAuthSession | MfaChallengeIssued> {
    return this.respondOrChallenge(response, await this.auth.signInWithPassword(body, SURFACE));
  }

  @Public()
  @UseGuards(ManagementCsrfGuard)
  @Post('auth/google')
  @HttpCode(HttpStatus.OK)
  @CsrfHeaderDoc
  @ApiOperation({ operationId: 'signInWithGoogle', summary: 'Sign in with a Google ID token' })
  @ApiOkResponse({ type: ManagementAuthSession })
  public async signInWithGoogle(
    @Body() body: GoogleSignInRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ManagementAuthSession | MfaChallengeIssued> {
    return this.respondOrChallenge(
      response,
      await this.auth.signInWithGoogle(body.idToken, SURFACE),
    );
  }

  /** Second step of sign-in for accounts with an authenticator (ADR-0008). Sets the cookie. */
  @Public()
  @UseGuards(ManagementCsrfGuard)
  @Post('auth/mfa/verify')
  @HttpCode(HttpStatus.OK)
  @CsrfHeaderDoc
  @ApiOperation({
    operationId: 'verifyMfaChallenge',
    summary: 'Complete sign-in with a second factor',
  })
  @ApiOkResponse({ type: ManagementAuthSession })
  public async verifyMfaChallenge(
    @Body() body: MfaChallengeVerifyRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ManagementAuthSession> {
    const session = await this.auth.completeMfaChallenge(
      body.challengeToken,
      SURFACE,
      secondFactorOf(body),
    );
    return this.respond(response, session);
  }

  @Public()
  @UseGuards(ManagementCsrfGuard)
  @Post('auth/refresh')
  @HttpCode(HttpStatus.OK)
  @CsrfHeaderDoc
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOperation({ operationId: 'refreshSession', summary: 'Rotate the refresh cookie' })
  @ApiOkResponse({ type: ManagementAuthSession })
  public async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ManagementAuthSession> {
    try {
      const token = this.cookie.read(request);
      if (!token) throw IdentityErrors.invalidRefreshToken();
      return this.respond(response, await this.auth.refresh(token, SURFACE));
    } catch (error) {
      // A refresh that fails for any reason leaves no usable cookie behind.
      this.cookie.clear(response);
      throw error;
    }
  }

  @Public()
  @UseGuards(ManagementCsrfGuard)
  @Post('auth/sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  @CsrfHeaderDoc
  @ApiCookieAuth(REFRESH_COOKIE)
  @ApiOperation({ operationId: 'signOut', summary: 'Revoke the session of the refresh cookie' })
  @ApiNoContentResponse()
  public async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.signOut(this.cookie.read(request), SURFACE);
    this.cookie.clear(response);
  }

  @Post('auth/sign-out-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'signOutAllSessions',
    summary: 'Revoke every session of the account',
  })
  @ApiNoContentResponse()
  public async signOutAll(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.signOutEverywhere(principal.userId);
    this.cookie.clear(response);
  }

  @Public()
  @Post('auth/email-verification/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'confirmEmailVerification', summary: 'Verify the account email' })
  @ApiNoContentResponse()
  public async confirmEmailVerification(@Body() body: EmailTokenRequest): Promise<void> {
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
    await this.auth.resendEmailVerification(principal.userId, localeOf(acceptLanguage));
  }

  @Public()
  @Post('auth/password-reset/request')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ operationId: 'requestPasswordReset', summary: 'Email a password-reset link' })
  @ApiAcceptedResponse()
  public async requestPasswordReset(
    @Body() body: PasswordResetRequest,
    @Headers('accept-language') acceptLanguage?: string,
  ): Promise<void> {
    await this.auth.requestPasswordReset(body.email, localeOf(acceptLanguage));
  }

  @Public()
  @Post('auth/password-reset/confirm')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'confirmPasswordReset',
    summary: 'Set a new password with a reset token',
  })
  @ApiNoContentResponse()
  public async confirmPasswordReset(@Body() body: PasswordResetConfirmRequest): Promise<void> {
    await this.auth.confirmPasswordReset(body.token, body.newPassword);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'getCurrentUser', summary: "The authenticated user's identity" })
  @ApiOkResponse({ type: CurrentUser })
  public async me(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<CurrentUser> {
    return this.auth.currentUser(principal.userId);
  }

  /** A first factor that needs MFA answers 202 with the challenge: no session, no cookie. */
  private respondOrChallenge(
    response: Response,
    result: IssuedSession | MfaChallengeIssued,
  ): ManagementAuthSession | MfaChallengeIssued {
    if ('challengeToken' in result) {
      response.status(HttpStatus.ACCEPTED);
      return { challengeToken: result.challengeToken, expiresIn: result.expiresIn };
    }
    return this.respond(response, result);
  }

  private respond(response: Response, session: IssuedSession): ManagementAuthSession {
    this.cookie.set(response, session.refreshToken, session.refreshTokenMaxAge);
    return { accessToken: session.accessToken, tokenType: 'Bearer', expiresIn: session.expiresIn };
  }
}
