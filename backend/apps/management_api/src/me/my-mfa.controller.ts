import { Body, Controller, Get, Header, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { MfaStatusView, TotpEnrollmentView } from '../../../../packages/modules/identity';
import { MfaService } from '../../../../packages/modules/identity';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import { RefreshCookie } from '../auth/refresh-cookie';
import { SecondFactorRequest } from './dto/second-factor-request.dto';
import { TotpCodeRequest } from './dto/totp-code-request.dto';
import { secondFactorOf } from './second-factor';

/**
 * The signed-in account's own multi-factor authentication (ADR-0008; contract:
 * management/paths/mfa.yaml). Every operation needs an authenticated session. Responses that
 * carry a secret or recovery codes are `Cache-Control: no-store` and are never repeated.
 */
@ApiTags('identity')
@ApiBearerAuth()
@Controller('me/mfa')
export class MyMfaController {
  public constructor(
    private readonly mfa: MfaService,
    private readonly cookie: RefreshCookie,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'getMfaStatus', summary: 'MFA status of the account' })
  public status(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<MfaStatusView> {
    return this.mfa.status(principal.userId);
  }

  @Post('totp/enrollment')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ operationId: 'startTotpEnrollment', summary: 'Start TOTP enrollment' })
  public start(@CurrentPrincipal() principal: AuthenticatedPrincipal): Promise<TotpEnrollmentView> {
    return this.mfa.startEnrollment(principal.userId);
  }

  @Post('totp/enrollment/confirm')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ operationId: 'confirmTotpEnrollment', summary: 'Confirm TOTP enrollment' })
  public confirm(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: TotpCodeRequest,
  ): Promise<{ recoveryCodes: string[] }> {
    return this.mfa.confirmEnrollment(principal, body.code);
  }

  @Post('recovery-codes')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ operationId: 'regenerateRecoveryCodes', summary: 'Replace the recovery codes' })
  public regenerate(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: TotpCodeRequest,
  ): Promise<{ recoveryCodes: string[] }> {
    return this.mfa.regenerateRecoveryCodes(principal.userId, body.code);
  }

  @Post('totp/disable')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'disableTotp', summary: 'Remove the authenticator' })
  public async disable(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: SecondFactorRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.mfa.disable(principal.userId, secondFactorOf(body));
    // Every session was revoked, this one included.
    this.cookie.clear(response);
  }
}
