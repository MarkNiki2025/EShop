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

  private async changeStatus(
    { orderId, status, cancelReason = null, paymentUrl }: StatusChange,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const [order] = await transaction.order.updateManyAndReturn({
      where: { id: orderId, status: { in: getStatusesBefore(status) } },
      data: { status, cancelReason, paymentUrl },
      select: { userId: true },
    });
    if (!order) return;

    runAfterCommit(() =>
      this.liveUpdates.sendOrderStatus(order.userId, {
        orderId,
        status,
        cancelReason,
      }),
    );
  }
}
