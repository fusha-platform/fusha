import { Injectable } from '@nestjs/common';
import type { OrganizationAccess } from '../../providers';
import { AuditService } from '../../audit';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { pageArgs, toPage } from '../../../shared/src/http/pagination';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import { CatalogErrors } from '../domain/activity-rules';
import type { MediaAssetInput } from '../domain/media-rules';
import { assertValidAsset, organizationPrefix, PLATFORM_PREFIX } from '../domain/media-rules';
import type { MediaAssetView } from './media-views';
import { toMediaAssetView } from './media-views';

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';

/**
 * Registers references to stored media. No storage integration is approved, so nothing is
 * uploaded or fetched: the caller states where the object lives (`storageKey`) and what it is.
 * Assets are write-once. Runs after OrganizationAccessService authorized the caller.
 */
@Injectable()
export class MediaService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  public register(
    actorId: string,
    access: OrganizationAccess,
    input: MediaAssetInput,
  ): Promise<MediaAssetView> {
    return this.store(actorId, access.organizationId, input);
  }

  /** Platform-owned asset (`organizationId` null, keys under `platform/`). Caller holds `promotions.manage`. */
  public registerPlatform(actorId: string, input: MediaAssetInput): Promise<MediaAssetView> {
    return this.store(actorId, null, input);
  }

  private async store(
    actorId: string,
    organizationId: string | null,
    input: MediaAssetInput,
  ): Promise<MediaAssetView> {
    assertValidAsset(input, organizationId ? organizationPrefix(organizationId) : PLATFORM_PREFIX);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.mediaAsset.create({
          data: { ...input, organizationId, createdById: actorId },
        });
        await this.audit.record(tx, {
          actor: { type: 'user', userId: actorId },
          action: 'media.registered',
          targetType: 'media_asset',
          targetId: row.id,
          metadata: { organizationId, type: row.type },
        });
        return toMediaAssetView(row);
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw CatalogErrors.mediaAlreadyRegistered();
      throw error;
    }
  }

  public list(access: OrganizationAccess, query: PageQuery): Promise<Page<MediaAssetView>> {
    return this.page(access.organizationId, query);
  }

  public listPlatform(query: PageQuery): Promise<Page<MediaAssetView>> {
    return this.page(null, query);
  }

  private async page(
    organizationId: string | null,
    query: PageQuery,
  ): Promise<Page<MediaAssetView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.mediaAsset.findMany({
      where: { AND: [{ organizationId }, args.where] },
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, toMediaAssetView);
  }
}
