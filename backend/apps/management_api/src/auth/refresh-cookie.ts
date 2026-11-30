import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { Environment } from '../../../../packages/shared/src/config/environment';
import { corsOrigins } from '../../../../packages/shared/src/config/environment';
import { ErrorCodes } from '../../../../packages/shared/src/http/error-codes';
import { ProblemException } from '../../../../packages/shared/src/http/problem.exception';

/**
 * Management refresh-cookie transport (R-05, D-A1). The Management Dashboard and the API are always
 * same-site; cross-site cookie authentication is prohibited. Host-only (no Domain), HttpOnly,
 * SameSite=Strict, Secure unless explicitly relaxed for local development, and scoped to the
 * auth routes so no other request carries it.
 */
export const REFRESH_COOKIE = 'fusha_mgmt_rt';
export const REFRESH_COOKIE_PATH = '/api/v1/management/auth';
export const CSRF_HEADER = 'x-csrf-protection';

@Injectable()
export class RefreshCookie {
  private readonly secure: boolean;

  public constructor(config: ConfigService<Environment, true>) {
    this.secure = config.get('MANAGEMENT_COOKIE_SECURE', { infer: true });
  }

  public read(request: Request): string | undefined {
    for (const part of (request.headers.cookie ?? '').split(';')) {
      const separator = part.indexOf('=');
      if (separator > 0 && part.slice(0, separator).trim() === REFRESH_COOKIE) {
        const value = part.slice(separator + 1).trim();
        return value.length > 0 ? value : undefined;
      }
    }
    return undefined;
  }

  public set(response: Response, token: string, maxAgeSeconds: number): void {
    response.cookie(REFRESH_COOKIE, token, { ...this.options(), maxAge: maxAgeSeconds * 1000 });
  }

  public clear(response: Response): void {
    response.clearCookie(REFRESH_COOKIE, this.options());
  }

  private options(): CookieOptions {
    return { httpOnly: true, secure: this.secure, sameSite: 'strict', path: REFRESH_COOKIE_PATH };
  }
}

/**
 * CSRF protection for operations that set, read or clear the refresh cookie: the fixed custom
 * header (which forces a CORS preflight) and an `Origin` that exactly matches an allowed origin.
 */
@Injectable()
export class ManagementCsrfGuard implements CanActivate {
  private readonly origins: Set<string>;

  public constructor(config: ConfigService<Environment, true>) {
    this.origins = new Set(
      corsOrigins({ CORS_ORIGINS: config.get('CORS_ORIGINS', { infer: true }) }),
    );
  }

  public canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const origin = request.header('origin');
    if (request.header(CSRF_HEADER) !== '1' || !origin || !this.origins.has(origin)) {
      throw new ProblemException(
        403,
        ErrorCodes.csrfCheckFailed,
        'The request failed the cross-site request check.',
      );
    }
    return true;
  }
}
