import { setTimeout } from "node:timers/promises";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import type { Order } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { OrdersService } from "@/internal/orders/orders.service.js";

const POLL_INTERVAL_MS = 1_000;
const BATCH_SIZE = 50;

@Injectable()
export class OrderExpiryService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(OrderExpiryService.name);
  private readonly stopping = new AbortController();
  private loop: Promise<void> | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  onApplicationBootstrap(): void {
    this.loop = this.run();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await this.loop;
  }

  private async run(): Promise<void> {
    while (!this.stopping.signal.aborted) {
      await this.cancelExpiredOrders().catch((error: unknown) => {
        this.logger.error({ err: error }, "Reading expired orders failed");
      });
      await this.pause();
    }
  }

  private async cancelExpiredOrders(): Promise<void> {
    const expired = await this.prisma.order.findMany({
      where: {
        status: { in: ["reserved", "payment"] },
        expiresAt: { lte: new Date() },
      },
      orderBy: { expiresAt: "asc" },
      take: BATCH_SIZE,
      select: { id: true, stockReservedEventId: true },
    });

    for (const order of expired) {
      if (this.stopping.signal.aborted) return;
      await this.cancelExpiredOrder(order);
    }
  }

  private async cancelExpiredOrder(
    order: Pick<Order, "id" | "stockReservedEventId">,
  ): Promise<void> {
    try {
      await this.orders.cancelExpiredOrder(order);
    } catch (error) {
      this.logger.error(
        { err: error, orderId: order.id },
        "Expired order not cancelled",
      );
    }
  }

  private async pause(): Promise<void> {
    const { signal } = this.stopping;
    await setTimeout(POLL_INTERVAL_MS, undefined, { signal }).catch(
      () => undefined,
    );
  }
}
