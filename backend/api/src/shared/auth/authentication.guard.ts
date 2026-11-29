import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCodes } from '../http/error-codes';
import { ProblemException } from '../http/problem.exception';
import { IS_PUBLIC_ROUTE } from './public.decorator';

/**
 * Global, fail-closed authentication guard.
 *
 * Phase 1 foundation: no credential verifier exists yet. The authentication contract is a
 * draft (ADR-0004; web cookie configuration still open). Every route that is not explicitly
 * marked @Public() is therefore rejected with 401 `unauthenticated`.
 *
 * The identity slice adds access-token verification here. It must keep deny-by-default and
 * must never treat client-supplied role or permission data as authoritative.
 */
@Injectable()
export class AuthenticationGuard implements CanActivate {
  public constructor(private readonly reflector: Reflector) {}

  public canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) return true;
    throw new ProblemException(401, ErrorCodes.unauthenticated, 'Authentication is required.');
  }
}
