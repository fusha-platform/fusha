import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { createParamDecorator, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type {
  OrganizationAccess,
  OrganizationPermission,
} from '../../../../packages/modules/providers';
import { OrganizationAccessService } from '../../../../packages/modules/providers';
import type { AuthenticatedRequest } from '../../../../packages/shared/src/auth/current-principal.decorator';
import { ErrorCodes } from '../../../../packages/shared/src/http/error-codes';
import { ProblemException } from '../../../../packages/shared/src/http/problem.exception';

const REQUIRED_PERMISSION = 'fusha:organizationPermission';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type OrganizationRequest = AuthenticatedRequest & { organizationAccess?: OrganizationAccess };

/** Declares the organization permission a Provider Dashboard route needs. */
export const RequireOrganizationPermission = (
  permission: OrganizationPermission,
): MethodDecorator & ClassDecorator => SetMetadata(REQUIRED_PERMISSION, permission);

/** The access the guard resolved for this request. */
export const CurrentOrganization = createParamDecorator(
  (_data: unknown, context: ExecutionContext): OrganizationAccess => {
    const access = context.switchToHttp().getRequest<OrganizationRequest>().organizationAccess;
    if (!access) throw new Error('CurrentOrganization used without OrganizationPermissionGuard');
    return access;
  },
);

/**
 * Organization-scoped authorization for every Provider Dashboard route (§2.1 items 5 and 11).
 * Runs after the global authentication guard. The `:organizationId` route parameter is only a
 * reference; access comes from the caller's own Active membership. A route without a declared
 * permission is refused (fail closed).
 */
@Injectable()
export class OrganizationPermissionGuard implements CanActivate {
  public constructor(
    private readonly reflector: Reflector,
    private readonly access: OrganizationAccessService,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<OrganizationPermission | undefined>(
      REQUIRED_PERMISSION,
      [context.getHandler(), context.getClass()],
    );
    const request = context.switchToHttp().getRequest<OrganizationRequest>();
    if (!permission || !request.principal) {
      throw new ProblemException(403, ErrorCodes.forbidden, 'The route declares no permission.');
    }
    const organizationId = String(request.params.organizationId ?? '');
    if (!UUID.test(organizationId)) {
      throw new ProblemException(400, ErrorCodes.validationFailed, 'The request is invalid.', [
        { field: 'organizationId', code: 'isUuid' },
      ]);
    }
    request.organizationAccess = await this.access.authorize(
      request.principal.userId,
      organizationId,
      permission,
    );
    return true;
  }
}
