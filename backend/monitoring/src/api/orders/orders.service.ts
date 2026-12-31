import { ApiException } from "@eshop/shared/backend-infra";
import type {
  KafkaMessage,
  OrderSummariesPage,
  OrderTrace,
} from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import { PAGE_SIZE, toNewestFirstPage } from "@/common/pagination.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { toKafkaMessage } from "@/internal/kafka-messages/kafka-message.domain.js";
import { summarizeOrder } from "./orders.domain.js";

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async getPage(before: number | undefined): Promise<OrderSummariesPage> {
    const { rows: orderIds, hasMore } = toNewestFirstPage(
      await this.findOrderIds(before),
      { before },
    );
    const messagesByOrder = await this.findMessagesByOrder(orderIds);
    return {
      orders: orderIds.flatMap((id) => {
        const [first, ...rest] = messagesByOrder.get(id) ?? [];
        return first ? [summarizeOrder(id, [first, ...rest])] : [];
      }),
      hasMore,
    };
  }

  async getTrace(orderId: string): Promise<OrderTrace> {
    const messagesByOrder = await this.findMessagesByOrder([orderId]);
    const [first, ...rest] = messagesByOrder.get(orderId) ?? [];
    if (!first) throw new ApiException("NOT_FOUND", "Order is not found");
    return {
      order: summarizeOrder(orderId, [first, ...rest]),
      messages: [first, ...rest],
      handlings: [],
      logs: [],
    };
  }

  private async findOrderIds(before: number | undefined): Promise<string[]> {
    const rows = await this.prisma.kafkaMessage.findMany({
      where: {
        type: "CreateOrder",
        isDuplicate: false,
        error: null,
        orderId: { not: null },
        position: { lt: before },
      },
      select: { orderId: true },
      orderBy: { position: "desc" },
      take: PAGE_SIZE + 1,
    });
    return rows.flatMap(({ orderId }) => orderId ?? []);
  }

  private async findMessagesByOrder(
    orderIds: string[],
  ): Promise<Map<string, KafkaMessage[]>> {
    const rows = await this.prisma.kafkaMessage.findMany({
      where: { orderId: { in: orderIds } },
      orderBy: { position: "asc" },
    });
    const messagesByOrder = new Map<string, KafkaMessage[]>();
    for (const row of rows) {
      const orderId = String(row.orderId);
      const messages = messagesByOrder.get(orderId) ?? [];
      messagesByOrder.set(orderId, [...messages, toKafkaMessage(row)]);
    }
    return messagesByOrder;
  }
}
