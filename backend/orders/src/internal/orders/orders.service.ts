import { randomUUID } from "node:crypto";
import {
  type AppEvent,
  type CancelReason,
  type OrderStatus,
  scenarioProductIds,
} from "@eshop/shared/contracts";
import { createEvent, OnEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable, Logger } from "@nestjs/common";
import type { Order, Prisma } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { calculateExpiry, canChangeStatus } from "./order.domain.js";

type RequestedItems = AppEvent<"CreateOrder">["payload"]["items"];
type PricedItems = AppEvent<"OrderCreated">["payload"]["items"];
type StatusChange = {
  orderId: string;
  status: OrderStatus;
  cancelReason?: CancelReason;
  expiresAt?: Date;
  stockReservedEventId?: string;
};
type ExpiredOrder = Pick<Order, "id" | "stockReservedEventId">;
type UnpaidOrder = {
  orderId: string;
  reason: UnpaidReason;
  causationId: string | null;
};
type UnpaidReason = Exclude<CancelReason, "OUT_OF_STOCK">;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
  ) {}

  @OnEvent("CreateOrder")
  async createOrder(
    event: AppEvent<"CreateOrder">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, customer } = event.payload;
    const items = await this.priceItems(event.payload.items, transaction);
    const total = this.calculateTotal(items);
    const { name, email, phone, address } = customer;

    await transaction.order.create({
      data: {
        id: orderId,
        customerName: name,
        email,
        phone,
        address,
        total,
        correlationId: event.correlationId,
        items: { create: items },
      },
    });

    const orderCreated = createEvent("OrderCreated", {
      orderId,
      customer: { name, email },
      items,
      total,
    });
    await this.outbox.add(transaction, orderId, orderCreated);
  }

  @OnEvent("StockReserved")
  async requestPayment(
    event: AppEvent<"StockReserved">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    const order = await this.changeStatus(
      {
        orderId,
        status: "reserved",
        expiresAt: calculateExpiry(new Date()),
        stockReservedEventId: event.id,
      },
      transaction,
    );
    if (!order) return;

    const paymentRequested = createEvent("PaymentRequested", {
      orderId,
      paymentId: randomUUID(),
      amount: order.total,
      isSimulated: await this.isScenarioOrder(orderId, transaction),
    });
    await this.outbox.add(transaction, orderId, paymentRequested);
  }

  @OnEvent("PaymentLinkCreated")
  async awaitPayment(
    event: AppEvent<"PaymentLinkCreated">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    await this.changeStatus({ orderId, status: "payment" }, transaction);
  }

  @OnEvent("PaymentSucceeded")
  async confirmOrder(
    event: AppEvent<"PaymentSucceeded">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    const order = await this.changeStatus(
      { orderId, status: "confirmed" },
      transaction,
    );
    if (!order) return;

    const { customerName: name, email, phone, address, total } = order;
    const items = await transaction.orderItem.findMany({
      where: { orderId },
      select: { productId: true, name: true, price: true, quantity: true },
    });
    const orderConfirmed = createEvent("OrderConfirmed", {
      orderId,
      customer: { name, email, phone, address },
      items,
      total,
    });
    await this.outbox.add(transaction, orderId, orderConfirmed);
  }

  @OnEvent("StockReservationFailed")
  async cancelOutOfStockOrder(
    event: AppEvent<"StockReservationFailed">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    const reason: CancelReason = "OUT_OF_STOCK";
    const order = await this.changeStatus(
      { orderId, status: "cancelled", cancelReason: reason },
      transaction,
    );
    if (!order) return;

    const { customerName: name, email } = order;
    const orderCancelled = createEvent("OrderCancelled", {
      orderId,
      reason,
      customer: { name, email },
    });
    await this.outbox.add(transaction, orderId, orderCancelled);
  }

  @OnEvent("PaymentFailed")
  async cancelDeclinedOrder(
    event: AppEvent<"PaymentFailed">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    await this.cancelUnpaidOrder(
      { orderId, reason: "PAYMENT_FAILED", causationId: event.id },
      transaction,
    );
  }

  async cancelExpiredOrder({
    id: orderId,
    stockReservedEventId: causationId,
  }: ExpiredOrder): Promise<void> {
    await this.prisma.$transaction((transaction) =>
      this.cancelUnpaidOrder(
        { orderId, reason: "PAYMENT_TIMEOUT", causationId },
        transaction,
      ),
    );
  }

  private async cancelUnpaidOrder(
    { orderId, reason, causationId }: UnpaidOrder,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const order = await this.changeStatus(
      { orderId, status: "cancelled", cancelReason: reason },
      transaction,
    );
    if (!order) return;

    const { customerName: name, email } = order;
    const cancelled = { orderId, reason, customer: { name, email } };
    const options = {
      correlationId: order.correlationId ?? randomUUID(),
      causationId,
    };
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("OrderCancelled", cancelled, options),
    );
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("CancelPayment", { orderId }, options),
    );
  }

  private async isScenarioOrder(
    orderId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<boolean> {
    const count = await transaction.orderItem.count({
      where: { orderId, productId: { in: scenarioProductIds } },
    });
    return count > 0;
  }

  private async changeStatus(
    { orderId, ...change }: StatusChange,
    transaction: Prisma.TransactionClient,
  ): Promise<Order | null> {
    const order = await transaction.order.findUniqueOrThrow({
      where: { id: orderId },
    });
    if (!canChangeStatus(order.status, change.status)) {
      this.logger.warn(
        { orderId, from: order.status, to: change.status },
        "Status change skipped",
      );
      return null;
    }

    await transaction.order.update({
      where: { id: orderId, status: order.status },
      data: change,
    });
    return order;
  }

  private async priceItems(
    requested: RequestedItems,
    transaction: Prisma.TransactionClient,
  ): Promise<PricedItems> {
    const items: PricedItems = [];
    for (const { productId, quantity } of requested) {
      const { name, price } = await transaction.productCopy.findUniqueOrThrow({
        where: { id: productId },
      });
      items.push({ productId, name, price, quantity });
    }
    return items;
  }

  private calculateTotal(items: { price: number; quantity: number }[]): number {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }
}
