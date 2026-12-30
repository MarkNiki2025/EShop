import type { AppEvent } from "@eshop/shared/contracts";
import { createEvent, OnEvent } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";
import { OutboxService } from "@/outbox/outbox.service.js";

type RequestedItems = AppEvent<"CreateOrder">["payload"]["items"];
type PricedItems = AppEvent<"OrderCreated">["payload"]["items"];

@Injectable()
export class OrdersService {
  constructor(private readonly outbox: OutboxService) {}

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
