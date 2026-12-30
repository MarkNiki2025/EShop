import type { AppEvent } from "@eshop/shared/contracts";
import { createEvent, OnEvent } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";
import { OutboxService } from "@/outbox/outbox.service.js";

type Item = { productId: string; quantity: number };

@Injectable()
export class StockService {
  constructor(private readonly outbox: OutboxService) {}

  @OnEvent("OrderCreated")
  async reserve(
    event: AppEvent<"OrderCreated">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, items } = event.payload;
    const reserved: Item[] = [];
    const missing: string[] = [];

    for (const { productId, quantity } of items) {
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
      await this.releaseReservedStock(reserved, transaction);
      const failed = createEvent("StockReservationFailed", {
        orderId,
        productIds: missing,
      });
      await this.outbox.add(transaction, orderId, failed);
      return;
    }

    await this.outbox.add(
      transaction,
      orderId,
      createEvent("StockReserved", { orderId }),
    );
    await this.announceStock(reserved, transaction);
  }

  private async releaseReservedStock(
    reserved: Item[],
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    for (const { productId, quantity } of reserved) {
      await transaction.product.update({
        where: { id: productId },
        data: { stock: { increment: quantity } },
      });
    }
  }

  private async announceStock(
    reserved: Item[],
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    for (const { productId } of reserved) {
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
