import { type AppEvent, eventTopics } from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";

@Injectable()
export class OutboxService {
  async add(
    transaction: Prisma.TransactionClient,
    key: string,
    event: AppEvent,
  ): Promise<void> {
    await transaction.outboxEvent.create({
      data: {
        eventId: event.id,
        topic: eventTopics[event.type],
        key,
        event: event as Prisma.InputJsonValue,
      },
    });
  }
}
