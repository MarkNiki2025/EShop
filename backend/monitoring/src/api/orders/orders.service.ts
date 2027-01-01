import { ApiException } from "@eshop/shared/backend-infra";
import type {
  KafkaMessage,
  OrderSummariesPage,
  OrderTrace,
} from "@eshop/shared/contracts";
import { Injectable, Logger, type MessageEvent } from "@nestjs/common";
import { debounceTime, filter, map, merge, type Observable } from "rxjs";
import { signalChanges } from "@/common/live-stream.js";
import { PAGE_SIZE, toNewestFirstPage } from "@/common/pagination.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import {
  readOrderId,
  toKafkaMessage,
} from "@/internal/kafka-messages/kafka-message.domain.js";
import { KafkaMessagesService } from "@/internal/kafka-messages/kafka-messages.service.js";
import { LokiService } from "@/internal/loki/loki.service.js";
import {
  buildOrderLogsQuery,
  listEventHandlings,
  type OrderLogRecord,
  parseOrderLogRecord,
  toLogLine,
} from "./order-logs.domain.js";
import { summarizeOrder } from "./orders.domain.js";

const LOGS_DELAY_MS = 5_000;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly loki: LokiService,
    private readonly messages: KafkaMessagesService,
  ) {}

  watchList(): Observable<MessageEvent> {
    return signalChanges(
      this.watchOrderIds().pipe(filter((orderId) => orderId !== null)),
    );
  }

  watchOrder(orderId: string): Observable<MessageEvent> {
    const changes = this.watchOrderIds().pipe(
      filter((changedId) => changedId === orderId),
    );
    return signalChanges(
      merge(changes, changes.pipe(debounceTime(LOGS_DELAY_MS))),
    );
  }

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
    const records = await this.fetchLogRecordsOrEmpty(orderId, [
      first,
      ...rest,
    ]);
    return {
      order: summarizeOrder(orderId, [first, ...rest]),
      messages: [first, ...rest],
      handlings: listEventHandlings(records),
      logs: records.map(toLogLine),
    };
  }

  private watchOrderIds(): Observable<string | null> {
    return this.messages
      .watchSaved()
      .pipe(
        map(({ event }) => readOrderId(event?.payload)?.toLowerCase() ?? null),
      );
  }

  private async fetchLogRecordsOrEmpty(
    orderId: string,
    messages: KafkaMessage[],
  ): Promise<OrderLogRecord[]> {
    try {
      const lines = await this.loki.queryRange(
        buildOrderLogsQuery({ orderId, messages, now: Date.now() }),
      );
      return lines.flatMap((line) => parseOrderLogRecord(line) ?? []);
    } catch (error) {
      this.logger.warn(
        { err: error, orderId },
        "Loki did not answer, the order is shown without its logs",
      );
      return [];
    }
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
