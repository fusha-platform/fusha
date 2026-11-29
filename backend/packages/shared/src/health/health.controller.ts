import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator';
import { ErrorCodes } from '../http/error-codes';
import { ProblemDetails } from '../http/problem-details';
import { ProblemException } from '../http/problem.exception';
import { PrismaService } from '../persistence/prisma.service';
import { HealthStatus } from './health-status.dto';

/** Operational probes. They sit outside /api/v1 and are not part of the versioned product API. */
@ApiTags('health')
@Public()
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  public constructor(private readonly prisma: PrismaService) {}

  @Get('live')
  @ApiOperation({ operationId: 'getLiveness', summary: 'Process liveness' })
  @ApiOkResponse({ type: HealthStatus })
  public live(): HealthStatus {
    return { status: 'ok' };
  }

  @Get('ready')
  @ApiOperation({
    operationId: 'getReadiness',
    summary: 'Readiness, including database reachability',
  })
  @ApiOkResponse({ type: HealthStatus })
  @ApiServiceUnavailableResponse({ type: ProblemDetails })
  public async ready(): Promise<HealthStatus> {
    if (!(await this.prisma.isReachable())) {
      throw new ProblemException(
        503,
        ErrorCodes.serviceUnavailable,
        'A required dependency is unavailable.',
        undefined,
        true,
      );
    }
    return { status: 'ok' };
  }
}
