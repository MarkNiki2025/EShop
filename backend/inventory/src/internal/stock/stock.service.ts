import type { AppEvent } from "@eshop/shared/contracts";
import { createEvent, OnEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";
import { mergeAndSortItems, type StockItem } from "./stock.domain.js";

@Injectable()
export class StockService {
  constructor(private readonly outbox: OutboxService) {}

  @OnEvent("OrderCreated")
  async reserve(
    event: AppEvent<"OrderCreated">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, items } = event.payload;
    const reserved: StockItem[] = [];
    const missing: string[] = [];

    for (const { productId, quantity } of mergeAndSortItems(items)) {
      const { count } = await transaction.product.updateMany({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (count === 0) {
        missing.push(productId);
      } else {
        reserved.push({ productId, quantity });
      }
    }

    if (missing.length > 0) {
      await this.returnToStock(reserved, transaction);
      const failed = createEvent("StockReservationFailed", {
        orderId,
        productIds: missing,
      });
      await this.outbox.add(transaction, orderId, failed);
      return;
    }

    await transaction.reservation.createMany({
      data: reserved.map((item) => ({ orderId, ...item })),
    });
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("StockReserved", { orderId }),
    );
    await this.announceStock(reserved, transaction);
  }

  @OnEvent("OrderCancelled")
  async releaseReservation(
    event: AppEvent<"OrderCancelled">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    const reservations = await transaction.reservation.updateManyAndReturn({
      where: { orderId, releasedAt: null },
      data: { releasedAt: new Date() },
    });
    if (reservations.length === 0) return;

    const released = mergeAndSortItems(reservations);
    await this.returnToStock(released, transaction);
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("StockReleased", { orderId }),
    );
    await this.announceStock(released, transaction);
  }

  private async returnToStock(
    items: StockItem[],
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    for (const { productId, quantity } of items) {
      await transaction.product.update({
        where: { id: productId },
        data: { stock: { increment: quantity } },
      });
    }
  }

  private async announceStock(
    items: StockItem[],
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    for (const { productId } of items) {
      const { id, name, imageUrl, price, stock } =
        await transaction.product.findUniqueOrThrow({
          where: { id: productId },
        });
      const changed = createEvent("ProductChanged", {
        id,
        name,
        imageUrl,
        price,
        available: stock,
      });
      await this.outbox.add(transaction, id, changed);
    }
  }
}
