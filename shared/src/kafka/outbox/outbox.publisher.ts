import { setTimeout } from "node:timers/promises";
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import type { AppEvent } from "@/contracts/events.js";
import { DeliveryChaosService } from "@/kafka/chaos/delivery-chaos.service.js";
import { EventPublisher } from "@/kafka/publisher/event-publisher.js";
import { OUTBOX_DATABASE, type OutboxDatabase } from "./outbox.database.js";

const POLL_INTERVAL_MS = 500;
const BATCH_SIZE = 100;

@Injectable()
export class OutboxPublisher
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(OutboxPublisher.name);
  private isRunning = true;
  private loop: Promise<void> | undefined;

  constructor(
    @Inject(OUTBOX_DATABASE) private readonly database: OutboxDatabase,
    private readonly publisher: EventPublisher,
    private readonly chaos: DeliveryChaosService,
  ) {}

  onApplicationBootstrap(): void {
    this.loop = this.run();
  }

  async onModuleDestroy(): Promise<void> {
    this.isRunning = false;
    await this.loop;
  }

  async publishPending(): Promise<void> {
    const rows = await this.database.outboxEvent.findMany({
      where: { sentAt: null },
      orderBy: { position: "asc" },
      take: BATCH_SIZE,
    });

    for (const row of rows) {
      if (!this.isRunning) return;
      if (this.chaos.shouldPostpone(row.position)) continue;
      const event = row.event as AppEvent;
      await this.publisher.publish(row.key, event);
      if (this.chaos.shouldDuplicate()) {
        await this.publisher.publish(row.key, event);
      }
      await this.database.outboxEvent.update({
        where: { position: row.position },
        data: { sentAt: new Date() },
      });
    }
  }

  private async run(): Promise<void> {
    while (this.isRunning) {
      try {
        await this.publishPending();
      } catch (error) {
        this.logger.error({ err: error }, "Outbox publishing failed");
      }
      await setTimeout(POLL_INTERVAL_MS);
    }
  }
}
