import { setTimeout } from "node:timers/promises";
import { ChaosSettingsService, isChosen } from "@eshop/shared/kafka";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { PaymentsService } from "@/api/payments/payments.service.js";
import type { Payment } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

const POLL_INTERVAL_MS = 500;
const BATCH_SIZE = 100;

@Injectable()
export class SimulatedPaymentsService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(SimulatedPaymentsService.name);
  private readonly stopping = new AbortController();
  private loop: Promise<void> | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    private readonly chaos: ChaosSettingsService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.chaos.isEnabled) this.loop = this.run();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await this.loop;
  }

  private async run(): Promise<void> {
    while (!this.stopping.signal.aborted) {
      await this.payDuePayments().catch((error: unknown) => {
        this.logger.error({ err: error }, "Reading simulated payments failed");
      });
      await this.pause();
    }
  }

  private async payDuePayments(): Promise<void> {
    const due = await this.prisma.payment.findMany({
      where: { status: "pending", autoPayAt: { lte: new Date() } },
      orderBy: { autoPayAt: "asc" },
      take: BATCH_SIZE,
    });
    for (const payment of due) {
      if (this.stopping.signal.aborted) return;
      await this.pay(payment);
    }
  }

  private async pay({
    id: paymentId,
    orderId,
    sessionId,
    correlationId,
  }: Payment): Promise<void> {
    if (!sessionId) return;
    const origin = { correlationId: correlationId ?? undefined };
    try {
      if (isChosen(this.chaos.getSettings().paymentFailureRate)) {
        await this.payments.failPayment({
          kind: "declined",
          paymentId,
          ...origin,
        });
      } else {
        await this.payments.acceptMoney({ kind: "paid", sessionId, ...origin });
      }
    } catch (error) {
      this.logger.error({ err: error, orderId }, "Simulated payment failed");
    }
  }

  private async pause(): Promise<void> {
    const { signal } = this.stopping;
    await setTimeout(POLL_INTERVAL_MS, undefined, { signal }).catch(
      () => undefined,
    );
  }
}
