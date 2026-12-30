import type { AppEvent } from "@eshop/shared/contracts";
import { OnEvent } from "@eshop/shared/kafka";
import { Inject, Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";
import { createCustomerEmail, createShopEmail } from "./email.templates.js";

export const SHOP_EMAIL = Symbol("SHOP_EMAIL");

@Injectable()
export class EmailsService {
  constructor(@Inject(SHOP_EMAIL) private readonly shopEmail: string) {}

  @OnEvent("OrderConfirmed")
  async saveEmails(
    event: AppEvent<"OrderConfirmed">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const order = event.payload;
    const { orderId, customer } = order;

    await transaction.email.createMany({
      data: [
        {
          orderId,
          kind: "customer",
          to: customer.email,
          ...createCustomerEmail(order),
        },
        {
          orderId,
          kind: "shop",
          to: this.shopEmail,
          ...createShopEmail(order),
        },
      ],
    });
  }
}
