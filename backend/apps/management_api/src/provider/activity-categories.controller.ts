import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ActivityCategoryView } from '../../../../packages/modules/catalog';
import { ActivitiesService } from '../../../../packages/modules/catalog';
import { AcceptedLanguages } from '../../../../packages/shared/src/http/accept-language';
import {
  OrganizationPermissionGuard,
  RequireOrganizationPermission,
} from './organization-permission.guard';

/**
 * The activity categories a provider can assign, under
 * `/api/v1/management/providers/{organizationId}/activity-categories`. Categories are platform
 * data; the route stays organization-scoped so only members with `activities.read` can read them.
 * Names follow `Accept-Language`.
 * Contract: management/paths/activities.yaml.
 */
@ApiBearerAuth()
@ApiTags('activities')
@UseGuards(OrganizationPermissionGuard)
@Controller(':organizationId/activity-categories')
export class ActivityCategoriesController {
  public constructor(private readonly activities: ActivitiesService) {}

  @Get()
  @RequireOrganizationPermission('activities.read')
  @ApiOperation({
    operationId: 'listActivityCategories',
    summary: 'Categories that can be assigned',
  })
  public list(
    @AcceptedLanguages() languages: string[],
  ): Promise<{ items: ActivityCategoryView[] }> {
    return this.activities.listCategories(languages);
  }
}
