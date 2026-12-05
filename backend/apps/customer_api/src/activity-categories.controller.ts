import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ActivitiesService } from '../../../packages/modules/catalog';
import { Public } from '../../../packages/shared/src/auth/public.decorator';
import { AcceptedLanguages } from '../../../packages/shared/src/http/accept-language';

/** Contract: customer/paths/discovery.yaml. Names follow `Accept-Language`. */
@ApiTags('discovery')
@Controller('activity-categories')
export class ActivityCategoriesController {
  public constructor(private readonly activities: ActivitiesService) {}

  @Public()
  @Get()
  @ApiOperation({
    operationId: 'listCustomerActivityCategories',
    summary: 'Activity categories for browsing',
  })
  public async list(
    @AcceptedLanguages() languages: string[],
  ): Promise<{ items: { id: string; code: string; name: string }[] }> {
    const { items } = await this.activities.listCategories(languages);
    return { items: items.map(({ id, code, name }) => ({ id, code, name })) };
  }
}
