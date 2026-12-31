import { randomUUID } from "node:crypto";
import { createEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import {
  createScenarioRequest,
  type RunOrder,
  type RunProgress,
  type SoldProduct,
  summarizeRun,
} from "./scenario.domain.js";

const START_TIMEOUT_MS = 30_000;

@Injectable()
export class ScenarioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
  ) {}

  async startRun(orderCount: number): Promise<void> {
    const orderIds = Array.from({ length: orderCount }, () => randomUUID());
    await this.prisma.$transaction(
      async (transaction) => {
        await transaction.chaosRun.create({
          data: {
            orders: { createMany: { data: orderIds.map(toRunOrder) } },
          },
        });
        for (const orderId of orderIds) {
          const event = createEvent(
            "CreateOrder",
            { orderId, ...createScenarioRequest(orderId) },
            { correlationId: randomUUID() },
          );
          await this.outbox.add(transaction, orderId, event);
        }
      },
      { timeout: START_TIMEOUT_MS },
    );
  }

  async findLastRun(): Promise<RunProgress | null> {
    const run = await this.prisma.chaosRun.findFirst({
      orderBy: { startedAt: "desc" },
    });
    if (!run) return null;

    const [orders, sold] = await Promise.all([
      this.readOrders(run.id),
      this.readSoldProducts(),
    ]);
    return {
      run: summarizeRun(run, orders),
      doubleChargedCount: orders.filter(({ chargeCount }) => chargeCount > 1)
        .length,
      sold,
    };
  }

  private async readOrders(runId: string): Promise<RunOrder[]> {
    return this.prisma.$queryRaw<RunOrder[]>`
      SELECT
        COALESCE(BOOL_OR(message."type" = 'CreateOrder'), false) AS "isCreated",
        MIN(message."receivedAt") FILTER (
          WHERE message."type" IN ('OrderConfirmed', 'OrderCancelled')
        ) AS "finishedAt",
        COUNT(DISTINCT message."eventId") FILTER (
          WHERE message."type" = 'PaymentSucceeded'
        )::int AS "chargeCount"
      FROM "chaos_run_orders" AS run_order
      LEFT JOIN "kafka_messages" AS message
        ON message."orderId" = run_order."orderId"
      WHERE run_order."runId" = ${runId}::uuid
      GROUP BY run_order."orderId"`;
  }

  private async readSoldProducts(): Promise<SoldProduct[]> {
    return this.prisma.$queryRaw<SoldProduct[]>`
      SELECT
        item ->> 'productId' AS "productId",
        SUM((item ->> 'quantity')::int)::int AS "quantity"
      FROM "chaos_run_orders" AS run_order
      JOIN "kafka_messages" AS message
        ON message."orderId" = run_order."orderId"
      CROSS JOIN LATERAL json_array_elements(
        message."event" -> 'payload' -> 'items'
      ) AS item
      WHERE message."type" = 'OrderConfirmed' AND NOT message."isDuplicate"
      GROUP BY item ->> 'productId'`;
  }
}

function toRunOrder(orderId: string): { orderId: string } {
  return { orderId };
}
