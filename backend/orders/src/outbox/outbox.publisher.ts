import { setTimeout } from "node:timers/promises";
import type { AppEvent } from "@eshop/shared/contracts";
import { EventPublisher } from "@eshop/shared/kafka";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

const POLL_INTERVAL_MS = 500;
const BATCH_SIZE = 100;

@Injectable()
export class OutboxPublisher
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(OutboxPublisher.name);
  private readonly stopping = new AbortController();
  private loop: Promise<void> | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly publisher: EventPublisher,
  ) {}

  onApplicationBootstrap(): void {
    this.loop = this.run();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await this.loop;
  }

  async publishPending(): Promise<void> {
    const rows = await this.prisma.outboxEvent.findMany({
      where: { sentAt: null },
      orderBy: { position: "asc" },
      take: BATCH_SIZE,
    });
    for (const row of rows) {
      await this.publisher.publish(row.key, row.event as unknown as AppEvent);
      await this.prisma.outboxEvent.update({
        where: { position: row.position },
        data: { sentAt: new Date() },
      });
    }
  }

  private async run(): Promise<void> {
    const { signal } = this.stopping;
    while (!signal.aborted) {
      try {
        await this.publishPending();
      } catch (error) {
        this.logger.error({ err: error }, "Outbox publishing failed");
      }
      await setTimeout(POLL_INTERVAL_MS, undefined, { signal }).catch(() => {});
    }
  }
}
