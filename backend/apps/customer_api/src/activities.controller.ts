import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { CustomerActivityView } from '../../../packages/modules/catalog';
import { DiscoveryService } from '../../../packages/modules/catalog';
import { Public } from '../../../packages/shared/src/auth/public.decorator';
import { AcceptedLanguages } from '../../../packages/shared/src/http/accept-language';
import type { Page } from '../../../packages/shared/src/http/pagination';
import { DiscoveryQuery } from './dto/discovery-query.dto';

/** Contract: customer/paths/discovery.yaml. Content follows `Accept-Language`. */
@ApiTags('discovery')
@Controller('activities')
export class ActivitiesController {
  public constructor(private readonly discovery: DiscoveryService) {}

  @Public()
  @Get()
  @ApiOperation({ operationId: 'listCustomerActivities', summary: 'Published activities' })
  public list(
    @Query() query: DiscoveryQuery,
    @AcceptedLanguages() languages: string[],
  ): Promise<Page<CustomerActivityView>> {
    return this.discovery.list(query, languages);
  }

  @Public()
  @Get(':activityId')
  @ApiOperation({ operationId: 'getCustomerActivity', summary: 'One published activity' })
  public get(
    @Param('activityId', ParseUUIDPipe) activityId: string,
    @AcceptedLanguages() languages: string[],
  ): Promise<CustomerActivityView> {
    return this.discovery.get(activityId, languages);
  }
}
