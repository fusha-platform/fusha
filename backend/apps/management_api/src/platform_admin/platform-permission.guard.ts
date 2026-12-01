import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { PlatformPermission } from '../../../../packages/modules/identity';
import { PlatformAuthorizationService } from '../../../../packages/modules/identity';
import type { AuthenticatedRequest } from '../../../../packages/shared/src/auth/current-principal.decorator';
import { ErrorCodes } from '../../../../packages/shared/src/http/error-codes';
import { ProblemException } from '../../../../packages/shared/src/http/problem.exception';

const REQUIRED_PERMISSION = 'fusha:platformPermission';

/** Declares the platform permission a Platform Admin Dashboard route needs. */
export const RequirePlatformPermission = (
  permission: PlatformPermission,
): MethodDecorator & ClassDecorator => SetMetadata(REQUIRED_PERMISSION, permission);

/**
 * Platform authorization for every Platform Admin Dashboard route. Roles are re-read from the
 * database on every request (never from the token); a verified email and, where enforced, MFA
 * are required. A route without a declared permission is refused (fail closed).
 */
@Injectable()
export class PlatformPermissionGuard implements CanActivate {
  public constructor(
    private readonly reflector: Reflector,
    private readonly authorization: PlatformAuthorizationService,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<PlatformPermission | undefined>(
      REQUIRED_PERMISSION,
      [context.getHandler(), context.getClass()],
    );
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!permission || !request.principal) {
      throw new ProblemException(403, ErrorCodes.forbidden, 'The route declares no permission.');
    }
    await this.authorization.authorize(request.principal, permission);
    return true;
  }
}
