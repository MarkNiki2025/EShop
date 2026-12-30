import { Injectable } from "@nestjs/common";
import { type AppEvent, eventTopics } from "@/contracts/events.js";
import type { OutboxTransaction } from "./outbox.database.js";

@Injectable()
export class OutboxService {
  async add(
    transaction: OutboxTransaction,
    key: string,
    event: AppEvent,
  ): Promise<void> {
    await transaction.outboxEvent.create({
      data: {
        key,
        event,
        topic: eventTopics[event.type],
        eventId: event.id,
      },
    });
  }
}
