import { randomUUID } from 'node:crypto';
import type { OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Environment } from '../config/environment';
import { PrismaService } from '../persistence/prisma.service';

export interface OutboxEventEnvelope {
  /** Unique event id. Consumers use it to deduplicate (for email: the Message-ID). */
  id: string;
  type: string;
  payload: Record<string, unknown>;
  attempts: number;
}

export interface OutboxHandler {
  handle(event: OutboxEventEnvelope): Promise<void>;
  /** Payload keys holding secrets. They are removed once the event is done or dead. */
  secretKeys: string[];
}

export const OUTBOX_MAX_ATTEMPTS = 8;
const LEASE_SECONDS = 60;
const BATCH_SIZE = 20;

/** Retry delay after a failed attempt: 5 s doubling, capped at one hour. */
export function backoffSeconds(attempts: number): number {
  return Math.min(5 * 2 ** Math.max(attempts - 1, 0), 3600);
}

/**
 * In-process outbox dispatcher (R-06, D-A7): no worker process, no Redis.
 *
 * Claiming uses `FOR UPDATE SKIP LOCKED`, so concurrent dispatchers never claim the same event. A
 * claim is a lease with a fencing token: an event whose lease expired (crashed instance) is claimed
 * again, and a late finish from the old holder changes nothing. Delivery is at least once; the
 * event id lets consumers deduplicate.
 */
@Injectable()
export class OutboxDispatcher implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(OutboxDispatcher.name);
  private readonly handlers = new Map<string, OutboxHandler>();
  private timer: NodeJS.Timeout | undefined;
  private stopped = false;

  public constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  public register(type: string, handler: OutboxHandler): void {
    if (this.handlers.has(type)) throw new Error(`Duplicate outbox handler for ${type}`);
    this.handlers.set(type, handler);
  }

  public onApplicationBootstrap(): void {
    if (!this.config.get('OUTBOX_DISPATCHER_ENABLED', { infer: true })) return;
    this.schedule();
  }

  public onModuleDestroy(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  /** Claims and processes one batch. Returns the number of events claimed. */
  public async dispatchBatch(limit = BATCH_SIZE): Promise<number> {
    const leaseToken = randomUUID();
    const claimed = await this.prisma.$queryRaw<OutboxEventEnvelope[]>`
      UPDATE outbox_events AS o
      SET status = 'processing', lease_token = ${leaseToken}::uuid,
          lease_until = now() + make_interval(secs => ${LEASE_SECONDS}),
          attempts = o.attempts + 1
      FROM (
        SELECT id FROM outbox_events
        WHERE (status = 'pending' AND available_at <= now())
           OR (status = 'processing' AND lease_until < now())
        ORDER BY available_at
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      ) AS c
      WHERE o.id = c.id
      RETURNING o.id, o.type, o.payload, o.attempts`;
    for (const event of claimed) await this.process(event, leaseToken);
    return claimed.length;
  }

  private async process(event: OutboxEventEnvelope, leaseToken: string): Promise<void> {
    const handler = this.handlers.get(event.type);
    const secrets = handler?.secretKeys ?? [];
    try {
      if (!handler) throw new Error('no handler registered');
      await handler.handle(event);
      await this.prisma.$executeRaw`
        UPDATE outbox_events
        SET status = 'done', processed_at = now(), lease_token = NULL, lease_until = NULL,
            last_error = NULL, payload = payload - ${secrets}::text[]
        WHERE id = ${event.id}::uuid AND lease_token = ${leaseToken}::uuid`;
    } catch (error) {
      const reason = error instanceof Error ? error.message.slice(0, 500) : 'unknown error';
      const dead = event.attempts >= OUTBOX_MAX_ATTEMPTS;
      // Never log the payload: it can hold secrets and personal data.
      this.logger.warn(
        `outbox event=${event.id} type=${event.type} attempt=${event.attempts} ${dead ? 'dead' : 'retry'}: ${reason}`,
      );
      await this.prisma.$executeRaw`
        UPDATE outbox_events
        SET status = ${dead ? 'dead' : 'pending'}::"OutboxStatus", last_error = ${reason},
            lease_token = NULL, lease_until = NULL,
            available_at = now() + make_interval(secs => ${backoffSeconds(event.attempts)}),
            payload = CASE WHEN ${dead} THEN payload - ${secrets}::text[] ELSE payload END
        WHERE id = ${event.id}::uuid AND lease_token = ${leaseToken}::uuid`;
    }
  }

  private schedule(): void {
    if (this.stopped) return;
    this.timer = setTimeout(
      () => {
        this.dispatchBatch()
          .catch((error: unknown) =>
            this.logger.error('outbox dispatch failed', error instanceof Error ? error.stack : ''),
          )
          .finally(() => this.schedule());
      },
      this.config.get('OUTBOX_POLL_INTERVAL_MS', { infer: true }),
    );
    this.timer.unref();
  }
}
