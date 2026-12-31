import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { createEvent, OutboxService } from "@eshop/shared/kafka";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import type { Email } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { MailService } from "@/internal/mail/mail.service.js";

const POLL_INTERVAL_MS = 2_000;
const RETRY_INTERVAL_MS = 60_000;
const BATCH_SIZE = 20;

@Injectable()
export class EmailSenderService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(EmailSenderService.name);
  private readonly stopping = new AbortController();
  private loop: Promise<void> | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly outbox: OutboxService,
  ) {}

  onApplicationBootstrap(): void {
    this.loop = this.run();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await this.loop;
  }

  async sendPending(): Promise<boolean> {
    const emails = await this.prisma.email.findMany({
      where: { sentAt: null },
      orderBy: { id: "asc" },
      take: BATCH_SIZE,
    });

    let areAllSent = true;
    for (const email of emails) {
      if (this.stopping.signal.aborted) break;
      try {
        await this.mail.send(email);
        await this.markAsSent(email);
      } catch (error) {
        areAllSent = false;
        const { orderId, kind } = email;
        this.logger.error({ err: error, orderId, kind }, "Email was not sent");
      }
    }
    return areAllSent;
  }

  private async markAsSent({
    id,
    orderId,
    kind,
    correlationId,
    causationId,
  }: Email): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.email.update({
        where: { id },
        data: { sentAt: new Date() },
      });
      await this.outbox.add(
        transaction,
        orderId,
        createEvent(
          "EmailSent",
          { orderId, kind },
          { correlationId: correlationId ?? randomUUID(), causationId },
        ),
      );
    });
  }

  private async run(): Promise<void> {
    while (!this.stopping.signal.aborted) {
      const areAllSent = await this.sendPending().catch((error: unknown) => {
        this.logger.error({ err: error }, "Reading emails failed");
        return false;
      });
      await this.pause(areAllSent ? POLL_INTERVAL_MS : RETRY_INTERVAL_MS);
    }
  }

  private async pause(delayMs: number): Promise<void> {
    const { signal } = this.stopping;
    await setTimeout(delayMs, undefined, { signal }).catch(() => undefined);
  }
}
