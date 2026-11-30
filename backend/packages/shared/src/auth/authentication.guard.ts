import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';
import { ErrorCodes } from '../http/error-codes';
import { ProblemException } from '../http/problem.exception';
import type { AccessTokenVerifier } from './access-token-verifier';
import { ACCESS_TOKEN_VERIFIER, surfaceOfPath } from './access-token-verifier';
import type { AuthenticatedRequest } from './current-principal.decorator';
import { IS_PUBLIC_ROUTE } from './public.decorator';

const BEARER = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/;

/**
 * Global, fail-closed authentication guard.
 *
 * Routes not marked @Public() need a Bearer access token whose audience is the surface the route
 * belongs to (D-A4): a Customer token never works on the Management API, and the reverse. The
 * verifier also checks that the session is still active and the account is Active, so sign-out,
 * password reset and account suspension take effect at once. It never trusts client-supplied role
 * or permission data.
 */
@Injectable()
export class AuthenticationGuard implements CanActivate {
  private verifier: AccessTokenVerifier | null | undefined;

  public constructor(
    private readonly reflector: Reflector,
    private readonly moduleRef: ModuleRef,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const audience = surfaceOfPath(request.path);
    const token = BEARER.exec(request.header('authorization') ?? '')?.[1];
    const verifier = this.resolveVerifier();
    const principal =
      audience && token && verifier ? await verifier.verify(token, audience) : undefined;
    if (!principal) {
      throw new ProblemException(401, ErrorCodes.unauthenticated, 'Authentication is required.');
    }
    request.principal = principal;
    return true;
  }

  // The verifier lives in the identity module; shared code must not import it.
  private resolveVerifier(): AccessTokenVerifier | null {
    if (this.verifier === undefined) {
      try {
        this.verifier = this.moduleRef.get<AccessTokenVerifier>(ACCESS_TOKEN_VERIFIER, {
          strict: false,
        });
      } catch {
        this.verifier = null;
      }
    }
    return this.verifier;
  }
}
