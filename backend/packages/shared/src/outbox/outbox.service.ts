import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';

export interface OutboxMessage {
  type: string;
  payload: Prisma.InputJsonObject;
}

/**
 * Writes outbox events (DATA-10 subset, D-A7). Always call inside the transaction that commits the
 * business change, so the event exists if and only if the change does. Never send email or call
 * other services inside a transaction; the dispatcher does that after commit.
 */
@Injectable()
export class OutboxService {
  public async enqueue(tx: Prisma.TransactionClient, message: OutboxMessage): Promise<string> {
    const event = await tx.outboxEvent.create({
      data: { type: message.type, payload: message.payload },
      select: { id: true },
    });
    return event.id;
  }
}
