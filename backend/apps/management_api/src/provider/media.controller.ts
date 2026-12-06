import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { MediaAssetView } from '../../../../packages/modules/catalog';
import { MediaService } from '../../../../packages/modules/catalog';
import type { OrganizationAccess } from '../../../../packages/modules/providers';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../../packages/shared/src/http/pagination';
import { MediaAssetInput } from '../shared/dto/media-asset-input.dto';
import {
  CurrentOrganization,
  OrganizationPermissionGuard,
  RequireOrganizationPermission,
} from './organization-permission.guard';

/**
 * Registered media references of the organization, under
 * `/api/v1/management/providers/{organizationId}/media`. Contract: management/paths/media.yaml.
 */
@ApiBearerAuth()
@ApiTags('media')
@UseGuards(OrganizationPermissionGuard)
@Controller(':organizationId/media')
export class MediaController {
  public constructor(private readonly media: MediaService) {}

  @Get()
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({ operationId: 'listMedia', summary: 'Media assets of the organization' })
  public list(
    @CurrentOrganization() access: OrganizationAccess,
    @Query() query: PageQuery,
  ): Promise<Page<MediaAssetView>> {
    return this.media.list(access, query);
  }

  @Post()
  @RequireOrganizationPermission('activities.manage')
  @ApiOperation({ operationId: 'registerMedia', summary: 'Register a stored image or video' })
  public register(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @CurrentOrganization() access: OrganizationAccess,
    @Body() body: MediaAssetInput,
  ): Promise<MediaAssetView> {
    return this.media.register(principal.userId, access, body);
  }
}
