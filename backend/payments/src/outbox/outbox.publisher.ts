import { setTimeout } from "node:timers/promises";
import type { AppEvent } from "@eshop/shared/contracts";
import { EventPublisher } from "@eshop/shared/kafka";
import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

const POLL_INTERVAL_MS = 500;
const BATCH_SIZE = 100;

@Injectable()
export class OutboxPublisher {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publisher: EventPublisher,
  ) {}
  private isRunning = true;
  private readonly logger = new Logger(OutboxPublisher.name);

  onApplicationBootstrap(): void {
    void this.run();
  }

  onModuleDestroy(): void {
    this.isRunning = false;
  }

  async publishPending(): Promise<void> {
    const rows = await this.prisma.outboxEvent.findMany({
      where: { sentAt: null },
      orderBy: { position: "asc" },
      take: BATCH_SIZE,
    });

    for (const e of rows) {
      await this.publisher.publish(e.key, e.event as AppEvent);
      await this.prisma.outboxEvent.update({
        where: { eventId: e.eventId },
        data: { sentAt: new Date() },
      });
    }
  }
  private async run(): Promise<void> {
    while (this.isRunning) {
      try {
        await this.publishPending();
      } catch (err) {
        this.logger.error(err);
      }
      await setTimeout(POLL_INTERVAL_MS, null);
    }
  }
}
