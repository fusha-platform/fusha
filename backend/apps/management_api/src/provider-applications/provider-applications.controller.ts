import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ProviderApplicationView } from '../../../../packages/modules/providers';
import { ProviderApplicationsService } from '../../../../packages/modules/providers';
import type { AuthenticatedPrincipal } from '../../../../packages/shared/src/auth/access-token-verifier';
import { CurrentPrincipal } from '../../../../packages/shared/src/auth/current-principal.decorator';
import type { Page } from '../../../../packages/shared/src/http/pagination';
import { PageQuery } from '../../../../packages/shared/src/http/pagination';
import { CreateProviderApplicationRequest } from './dto/create-provider-application-request.dto';
import { ProviderApplicationDetails } from './dto/provider-application-details.dto';

/**
 * Provider onboarding by the applicant (contract: management/paths/provider-applications.yaml).
 * Any signed-in account may apply; it only ever sees its own applications.
 */
@ApiTags('provider-applications')
@ApiBearerAuth()
@Controller('provider-applications')
export class ProviderApplicationsController {
  public constructor(private readonly applications: ProviderApplicationsService) {}

  @Post()
  @ApiOperation({
    operationId: 'createProviderApplication',
    summary: 'Start a provider application',
  })
  public create(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Body() body: CreateProviderApplicationRequest,
  ): Promise<ProviderApplicationView> {
    const { organizationType, ...details } = body;
    return this.applications.create(principal.userId, organizationType, details);
  }

  @Get()
  @ApiOperation({ operationId: 'listMyProviderApplications', summary: "The caller's applications" })
  public list(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Query() query: PageQuery,
  ): Promise<Page<ProviderApplicationView>> {
    return this.applications.listMine(principal.userId, query);
  }

  @Get(':applicationId')
  @ApiOperation({
    operationId: 'getMyProviderApplication',
    summary: 'One of the caller’s applications',
  })
  public get(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
  ): Promise<ProviderApplicationView> {
    return this.applications.getMine(principal.userId, applicationId);
  }

  @Put(':applicationId')
  @ApiOperation({
    operationId: 'updateProviderApplication',
    summary: 'Replace the editable fields',
  })
  public update(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
    @Body() body: ProviderApplicationDetails,
  ): Promise<ProviderApplicationView> {
    return this.applications.update(principal.userId, applicationId, body);
  }

  @Post(':applicationId/submit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'submitProviderApplication', summary: 'Submit for review' })
  public submit(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
  ): Promise<ProviderApplicationView> {
    return this.applications.submit(principal.userId, applicationId);
  }

  @Post(':applicationId/withdraw')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'withdrawProviderApplication', summary: 'Withdraw the application' })
  public withdraw(
    @CurrentPrincipal() principal: AuthenticatedPrincipal,
    @Param('applicationId', ParseUUIDPipe) applicationId: string,
  ): Promise<ProviderApplicationView> {
    return this.applications.withdraw(principal.userId, applicationId);
  }
}
