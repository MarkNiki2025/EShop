import { randomUUID } from "node:crypto";
import type { AppEvent } from "@eshop/shared/contracts";
import { OnEvent } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";

@Injectable()
export class OrdersService {
  @OnEvent("CreateOrder")
  async createOrder(
    event: AppEvent<"CreateOrder">,
    transaction: Prisma.TransactionClient,
  ) {
    const items = [];
    for (const { productId, quantity } of event.payload.items) {
      const item = await transaction.productCopy.findUniqueOrThrow({
        where: { id: productId },
      });
      const { name, price } = item;
      items.push({ price, name, quantity, productId });
    }
    const total = this.calculateTotal(items);
    const { name, email, phone, address } = event.payload.customer;
    await transaction.order.create({
      data: {
        id: randomUUID(),
        customerName: name,
        email,
        phone,
        address,
        total,
        items: { create: items },
      },
    });
  }

  private calculateTotal(items: { price: number; quantity: number }[]): number {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }
}
