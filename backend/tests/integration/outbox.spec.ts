import type { ConfigService } from '@nestjs/config';
import type { Environment } from '../../packages/shared/src/config/environment';
import { validateEnvironment } from '../../packages/shared/src/config/environment';
import type { OutboxEventEnvelope } from '../../packages/shared/src/outbox/outbox.dispatcher';
import {
  OUTBOX_MAX_ATTEMPTS,
  OutboxDispatcher,
} from '../../packages/shared/src/outbox/outbox.dispatcher';
import { OutboxService } from '../../packages/shared/src/outbox/outbox.service';
import { PrismaService } from '../../packages/shared/src/persistence/prisma.service';
import { assertTestDatabase } from './test-database';

/** The transactional outbox and its in-process dispatcher against PostgreSQL (D-A7). */
describe('Outbox (integration)', () => {
  const environment = validateEnvironment(process.env);
  const config = { get: (key: keyof Environment) => environment[key] } as unknown as ConfigService<
    Environment,
    true
  >;
  const prisma = new PrismaService(config);
  const outbox = new OutboxService();
  const dispatcherWith = (
    handle: (event: OutboxEventEnvelope) => Promise<void>,
  ): OutboxDispatcher => {
    const dispatcher = new OutboxDispatcher(prisma, config);
    dispatcher.register('test.event', { secretKeys: ['token'], handle });
    return dispatcher;
  };
  const enqueue = (payload: Record<string, string>): Promise<string> =>
    prisma.$transaction((tx) => outbox.enqueue(tx, { type: 'test.event', payload }));

  beforeEach(async () => {
    await assertTestDatabase(prisma);
    await prisma.$executeRawUnsafe('TRUNCATE outbox_events');
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('writes nothing when the surrounding transaction rolls back', async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await outbox.enqueue(tx, { type: 'test.event', payload: {} });
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    expect(await prisma.outboxEvent.count()).toBe(0);
  });

  it('delivers once, marks done and scrubs secret keys', async () => {
    const handled: string[] = [];
    const dispatcher = dispatcherWith(async (event) => void handled.push(event.id));
    const id = await enqueue({ to: 'a@example.com', token: 'secret' });
    expect(await dispatcher.dispatchBatch()).toBe(1);
    expect(await dispatcher.dispatchBatch()).toBe(0);
    expect(handled).toEqual([id]);
    const event = await prisma.outboxEvent.findUniqueOrThrow({ where: { id } });
    expect(event).toMatchObject({ status: 'done', attempts: 1, leaseToken: null });
    expect(event.payload).toEqual({ to: 'a@example.com' });
  });

  it('never lets concurrent dispatchers claim the same event (SKIP LOCKED)', async () => {
    const ids = await Promise.all(Array.from({ length: 30 }, (_, i) => enqueue({ n: String(i) })));
    const handled: string[] = [];
    const slow = async (event: OutboxEventEnvelope): Promise<void> => {
      handled.push(event.id);
      await new Promise((resolve) => setTimeout(resolve, 5));
    };
    const dispatchers = [dispatcherWith(slow), dispatcherWith(slow), dispatcherWith(slow)];
    await Promise.all(dispatchers.map((d) => d.dispatchBatch(30)));
    expect(handled.sort()).toEqual([...ids].sort());
    expect(await prisma.outboxEvent.count({ where: { status: 'done' } })).toBe(30);
  });

  it('retries with backoff and keeps the payload until the event is dead', async () => {
    const dispatcher = dispatcherWith(async () => {
      throw new Error('smtp down');
    });
    const id = await enqueue({ to: 'a@example.com', token: 'secret' });
    await dispatcher.dispatchBatch();
    let event = await prisma.outboxEvent.findUniqueOrThrow({ where: { id } });
    expect(event).toMatchObject({ status: 'pending', attempts: 1, lastError: 'smtp down' });
    expect(event.availableAt.getTime()).toBeGreaterThan(Date.now() + 3000);
    expect(await dispatcher.dispatchBatch()).toBe(0); // not due yet

    await prisma.outboxEvent.update({
      where: { id },
      data: { attempts: OUTBOX_MAX_ATTEMPTS - 1, availableAt: new Date(Date.now() - 1000) },
    });
    await dispatcher.dispatchBatch();
    event = await prisma.outboxEvent.findUniqueOrThrow({ where: { id } });
    expect(event).toMatchObject({ status: 'dead', attempts: OUTBOX_MAX_ATTEMPTS });
    expect(event.payload).toEqual({ to: 'a@example.com' });
  });

  it('reclaims an expired lease and ignores the late finish of the old holder', async () => {
    let release: () => void = () => undefined;
    const stuck = dispatcherWith(() => new Promise<void>((resolve) => (release = resolve)));
    const id = await enqueue({});
    const first = stuck.dispatchBatch();
    await new Promise((resolve) => setTimeout(resolve, 50));
    await prisma.outboxEvent.update({
      where: { id },
      data: { leaseUntil: new Date(Date.now() - 1000) },
    });

    const handled: string[] = [];
    await dispatcherWith(async (event) => void handled.push(event.id)).dispatchBatch();
    expect(handled).toEqual([id]);
    const done = await prisma.outboxEvent.findUniqueOrThrow({ where: { id } });
    expect(done).toMatchObject({ status: 'done', attempts: 2 });

    release();
    await first; // the old holder's update is fenced out by the lease token
    expect(await prisma.outboxEvent.findUniqueOrThrow({ where: { id } })).toMatchObject({
      status: 'done',
      attempts: 2,
    });
  });

  it('treats an event without a handler as a failure', async () => {
    await prisma.outboxEvent.create({ data: { type: 'unknown.event', payload: {} } });
    await dispatcherWith(async () => undefined).dispatchBatch();
    const event = await prisma.outboxEvent.findFirstOrThrow();
    expect(event).toMatchObject({ status: 'pending', lastError: 'no handler registered' });
  });
});
