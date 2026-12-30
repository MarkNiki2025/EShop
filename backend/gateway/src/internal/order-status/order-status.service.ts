import type { AppEvent, OrderStatusUpdate } from "@eshop/shared/contracts";
import { OnEvent, runAfterCommit } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import { LiveUpdatesService } from "@/api/live-updates/live-updates.service.js";
import type { Prisma } from "@/generated/prisma/client.js";
import { getStatusesBefore } from "./order-status.domain.js";

type StatusChange = Pick<OrderStatusUpdate, "orderId" | "status"> & {
  cancelReason?: OrderStatusUpdate["cancelReason"];
  paymentUrl?: string;
};

const orderState = {
  id: true,
  userId: true,
  status: true,
  cancelReason: true,
  isStockReturned: true,
  isRefunded: true,
} as const;

type OrderState = Prisma.OrderGetPayload<{ select: typeof orderState }>;

@Injectable()
export class OrderStatusService {
  constructor(private readonly liveUpdates: LiveUpdatesService) {}

  @OnEvent("OrderCreated")
  async savePricedItems(
    event: AppEvent<"OrderCreated">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, items, total } = event.payload;
    const { count } = await transaction.order.updateMany({
      where: { id: orderId },
      data: { total },
    });
    if (count === 0) return;

    await transaction.orderItem.deleteMany({ where: { orderId } });
    await transaction.orderItem.createMany({
      data: items.map((item) => ({ ...item, orderId })),
    });
  }

  @OnEvent("StockReserved")
  async markReserved(
    event: AppEvent<"StockReserved">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    await this.changeStatus({ orderId, status: "reserved" }, transaction);
  }

  @OnEvent("PaymentLinkCreated")
  async savePaymentLink(
    event: AppEvent<"PaymentLinkCreated">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, url } = event.payload;
    await this.changeStatus(
      { orderId, status: "payment", paymentUrl: url },
      transaction,
    );
  }

  @OnEvent("OrderConfirmed")
  async markConfirmed(
    event: AppEvent<"OrderConfirmed">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    await this.changeStatus({ orderId, status: "confirmed" }, transaction);
  }

  @OnEvent("OrderCancelled")
  async markCancelled(
    event: AppEvent<"OrderCancelled">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, reason } = event.payload;
    await this.changeStatus(
      { orderId, status: "cancelled", cancelReason: reason },
      transaction,
    );
  }

  @OnEvent("StockReleased")
  async markStockReturned(
    event: AppEvent<"StockReleased">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const orders = await transaction.order.updateManyAndReturn({
      where: { id: event.payload.orderId },
      data: { isStockReturned: true },
      select: orderState,
    });
    this.announceAfterCommit(orders);
  }

  @OnEvent("PaymentRefunded")
  async markRefunded(
    event: AppEvent<"PaymentRefunded">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const orders = await transaction.order.updateManyAndReturn({
      where: { id: event.payload.orderId },
      data: { isRefunded: true },
      select: orderState,
    });
    this.announceAfterCommit(orders);
  }

  private async changeStatus(
    { orderId, status, cancelReason = null, paymentUrl }: StatusChange,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const orders = await transaction.order.updateManyAndReturn({
      where: { id: orderId, status: { in: getStatusesBefore(status) } },
      data: { status, cancelReason, paymentUrl },
      select: orderState,
    });
    this.announceAfterCommit(orders);
  }

  private announceAfterCommit(orders: OrderState[]): void {
    for (const { id: orderId, userId, ...state } of orders) {
      runAfterCommit(() =>
        this.liveUpdates.sendOrderStatus(userId, { orderId, ...state }),
      );
    }
  }
}
