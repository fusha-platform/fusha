import { Injectable } from '@nestjs/common';
import { AuditService } from '../../audit';
import { IdentityDirectory } from '../../identity';
import type { Prisma } from '../../../shared/src/generated/prisma/client';
import type { Page, PageQuery } from '../../../shared/src/http/pagination';
import { pageArgs, toPage } from '../../../shared/src/http/pagination';
import { OutboxService } from '../../../shared/src/outbox/outbox.service';
import { PrismaService } from '../../../shared/src/persistence/prisma.service';
import type {
  ApplicationAction,
  ApplicationStatus,
  OrganizationType,
} from '../domain/provider-rules';
import { nextApplicationStatus, ProviderErrors } from '../domain/provider-rules';
import { ProviderEmailEvents } from './provider-email-events';
import type { ProviderApplicationView } from './views';
import { compact } from './views';

export interface ApplicationInput {
  name: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
}

type ApplicationRow = Prisma.ProviderApplicationGetPayload<{ include: { reviews: true } }>;

const isUniqueViolation = (error: unknown): boolean =>
  (error as { code?: unknown }).code === 'P2002';

/**
 * Provider onboarding (PROV-01, §3.1 items 1, 8 and 9; register §7). The applicant owns Draft and
 * Changes Requested applications; Admins review Pending Review ones. Approval creates the
 * organization and its active Owner membership in the same transaction as the decision, the
 * review record, the audit record and the outbox event, so no partial state can exist.
 */
@Injectable()
export class ProviderApplicationsService {
  public constructor(
    private readonly prisma: PrismaService,
    private readonly directory: IdentityDirectory,
    private readonly outbox: OutboxService,
    private readonly audit: AuditService,
  ) {}

  public async create(
    applicantId: string,
    organizationType: OrganizationType,
    input: ApplicationInput,
  ): Promise<ProviderApplicationView> {
    try {
      const row = await this.prisma.providerApplication.create({
        data: { applicantUserId: applicantId, organizationType, ...input },
        include: { reviews: true },
      });
      return toView(row);
    } catch (error) {
      if (isUniqueViolation(error)) throw ProviderErrors.openApplicationExists();
      throw error;
    }
  }

  public async listMine(
    applicantId: string,
    query: PageQuery,
  ): Promise<Page<ProviderApplicationView>> {
    return this.list({ applicantUserId: applicantId }, query);
  }

  /** The applicant sees only their own applications; anything else is not found. */
  public async getMine(applicantId: string, id: string): Promise<ProviderApplicationView> {
    const row = await this.prisma.providerApplication.findFirst({
      where: { id, applicantUserId: applicantId },
      include: { reviews: { orderBy: { createdAt: 'asc' } } },
    });
    if (!row) throw ProviderErrors.notFound();
    return toView(row);
  }

  public async update(
    applicantId: string,
    id: string,
    input: ApplicationInput,
  ): Promise<ProviderApplicationView> {
    return this.applicantTransition(applicantId, id, 'edit', {
      name: input.name,
      description: input.description ?? null,
      contactEmail: input.contactEmail ?? null,
      contactPhone: input.contactPhone ?? null,
    });
  }

  /** Submission needs a verified email (D-A2). */
  public async submit(applicantId: string, id: string): Promise<ProviderApplicationView> {
    const account = await this.directory.get(applicantId);
    if (!account?.emailVerified) throw ProviderErrors.emailNotVerified();
    return this.applicantTransition(applicantId, id, 'submit', { submittedAt: new Date() });
  }

  public async withdraw(applicantId: string, id: string): Promise<ProviderApplicationView> {
    return this.applicantTransition(applicantId, id, 'withdraw', { decidedAt: new Date() });
  }

  public async listForReview(
    status: ApplicationStatus | undefined,
    query: PageQuery,
  ): Promise<Page<ProviderApplicationView>> {
    return this.list(status ? { status } : { status: { not: 'Draft' } }, query);
  }

  /** Reviewers never see Drafts: they are the applicant's private work. */
  public async getForReview(id: string): Promise<ProviderApplicationView> {
    const row = await this.prisma.providerApplication.findFirst({
      where: { id, status: { not: 'Draft' } },
      include: { reviews: { orderBy: { createdAt: 'asc' } } },
    });
    if (!row) throw ProviderErrors.notFound();
    return toView(row);
  }

  /**
   * Atomic and idempotent approval. The application row is locked first, so concurrent approvals
   * serialize; approving an already approved application returns it unchanged and creates nothing.
   */
  public async approve(reviewerId: string, id: string): Promise<ProviderApplicationView> {
    return this.prisma.$transaction(async (tx) => {
      const application = await this.lockForReview(tx, id, reviewerId);
      if (application.status === 'Approved') return toView(application);
      nextApplicationStatus(application.status, 'approve');

      const now = new Date();
      const organization = await tx.organization.create({
        data: {
          type: application.organizationType,
          name: application.name,
          description: application.description,
          contactEmail: application.contactEmail,
          contactPhone: application.contactPhone,
          memberships: {
            create: { userId: application.applicantUserId, role: 'Owner', status: 'Active' },
          },
        },
        select: { id: true, name: true },
      });
      await tx.providerApplication.update({
        where: { id },
        data: { status: 'Approved', organizationId: organization.id, decidedAt: now },
      });
      await tx.providerApplicationReview.create({
        data: { applicationId: id, reviewerUserId: reviewerId, decision: 'Approved' },
      });
      await this.directory.bumpAuthorizationVersion(tx, application.applicantUserId);
      await this.notifyApplicant(tx, application.applicantUserId, 'Approved', organization.name);
      await this.audit.record(tx, {
        actor: { type: 'user', userId: reviewerId },
        action: 'provider_application.approved',
        targetType: 'provider_application',
        targetId: id,
        previousState: { status: application.status },
        newState: { status: 'Approved', organizationId: organization.id },
      });
      return this.reload(tx, id);
    });
  }

  public async reject(
    reviewerId: string,
    id: string,
    notes?: string,
  ): Promise<ProviderApplicationView> {
    return this.decide(reviewerId, id, 'reject', notes);
  }

  public async requestChanges(
    reviewerId: string,
    id: string,
    notes?: string,
  ): Promise<ProviderApplicationView> {
    return this.decide(reviewerId, id, 'request_changes', notes);
  }

  private async decide(
    reviewerId: string,
    id: string,
    action: 'reject' | 'request_changes',
    notes?: string,
  ): Promise<ProviderApplicationView> {
    return this.prisma.$transaction(async (tx) => {
      const application = await this.lockForReview(tx, id, reviewerId);
      const status = nextApplicationStatus(application.status, action);
      const decision = status === 'Rejected' ? 'Rejected' : 'ChangesRequested';
      await tx.providerApplication.update({
        where: { id },
        data: { status, ...(status === 'Rejected' ? { decidedAt: new Date() } : {}) },
      });
      await tx.providerApplicationReview.create({
        data: { applicationId: id, reviewerUserId: reviewerId, decision, notes },
      });
      await this.notifyApplicant(
        tx,
        application.applicantUserId,
        decision,
        application.name,
        notes,
      );
      await this.audit.record(tx, {
        actor: { type: 'user', userId: reviewerId },
        action: `provider_application.${status === 'Rejected' ? 'rejected' : 'changes_requested'}`,
        targetType: 'provider_application',
        targetId: id,
        previousState: { status: application.status },
        newState: { status },
      });
      return this.reload(tx, id);
    });
  }

  /** Locks the row, hides Drafts, and keeps applicants from reviewing their own application. */
  private async lockForReview(
    tx: Prisma.TransactionClient,
    id: string,
    reviewerId: string,
  ): Promise<ApplicationRow> {
    await tx.$queryRaw`SELECT 1 FROM provider_applications WHERE id = ${id}::uuid FOR UPDATE`;
    const application = await tx.providerApplication.findUnique({
      where: { id },
      include: { reviews: { orderBy: { createdAt: 'asc' } } },
    });
    if (!application || application.status === 'Draft') throw ProviderErrors.notFound();
    if (application.applicantUserId === reviewerId) {
      throw ProviderErrors.separationOfDuties('You cannot review your own application.');
    }
    return application;
  }

  private async applicantTransition(
    applicantId: string,
    id: string,
    action: ApplicationAction,
    data: Prisma.ProviderApplicationUpdateInput,
  ): Promise<ProviderApplicationView> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM provider_applications WHERE id = ${id}::uuid FOR UPDATE`;
      const application = await tx.providerApplication.findFirst({
        where: { id, applicantUserId: applicantId },
      });
      if (!application) throw ProviderErrors.notFound();
      const status = nextApplicationStatus(application.status, action);
      await tx.providerApplication.update({ where: { id }, data: { ...data, status } });
      if (action !== 'edit') {
        await this.audit.record(tx, {
          actor: { type: 'user', userId: applicantId },
          action: `provider_application.${action === 'submit' ? 'submitted' : 'withdrawn'}`,
          targetType: 'provider_application',
          targetId: id,
          previousState: { status: application.status },
          newState: { status },
        });
      }
      return this.reload(tx, id);
    });
  }

  private async notifyApplicant(
    tx: Prisma.TransactionClient,
    applicantId: string,
    decision: 'Approved' | 'Rejected' | 'ChangesRequested',
    organizationName: string,
    notes?: string,
  ): Promise<void> {
    const applicant = await this.directory.get(applicantId, tx);
    if (!applicant) return;
    await this.outbox.enqueue(tx, {
      type: ProviderEmailEvents.applicationDecided,
      payload: { to: applicant.email, decision, organizationName, ...(notes ? { notes } : {}) },
    });
  }

  private async list(
    where: Prisma.ProviderApplicationWhereInput,
    query: PageQuery,
  ): Promise<Page<ProviderApplicationView>> {
    const args = pageArgs(query);
    const rows = await this.prisma.providerApplication.findMany({
      where: { AND: [where, args.where] },
      include: { reviews: { orderBy: { createdAt: 'asc' } } },
      take: args.take,
      orderBy: args.orderBy,
    });
    return toPage(rows, query, toView);
  }

  private async reload(tx: Prisma.TransactionClient, id: string): Promise<ProviderApplicationView> {
    return toView(
      await tx.providerApplication.findUniqueOrThrow({
        where: { id },
        include: { reviews: { orderBy: { createdAt: 'asc' } } },
      }),
    );
  }
}

function toView(row: ApplicationRow): ProviderApplicationView {
  const { reviews } = row;
  return {
    ...compact({
      id: row.id,
      applicantUserId: row.applicantUserId,
      organizationType: row.organizationType,
      name: row.name,
      description: row.description,
      contactEmail: row.contactEmail,
      contactPhone: row.contactPhone,
      status: row.status,
      organizationId: row.organizationId,
      submittedAt: row.submittedAt,
      decidedAt: row.decidedAt,
      createdAt: row.createdAt,
    }),
    reviews: reviews.map((review) =>
      compact({
        id: review.id,
        decision: review.decision,
        notes: review.notes,
        createdAt: review.createdAt,
      }),
    ),
  };
}
