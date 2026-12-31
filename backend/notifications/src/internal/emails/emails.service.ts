import { type AppEvent, isScenarioEmail } from "@eshop/shared/contracts";
import { OnEvent } from "@eshop/shared/kafka";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";
import {
  createCancellationEmail,
  createCustomerEmail,
  createShopEmail,
} from "./email.templates.js";

export const SHOP_EMAIL = Symbol("SHOP_EMAIL");

@Injectable()
export class EmailsService {
  private readonly logger = new Logger(EmailsService.name);

  constructor(@Inject(SHOP_EMAIL) private readonly shopEmail: string) {}

  @OnEvent("OrderConfirmed")
  async saveEmails(
    event: AppEvent<"OrderConfirmed">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const order = event.payload;
    const { orderId, customer } = order;
    const { correlationId, id: causationId } = event;

    await transaction.email.createMany({
      data: [
        {
          orderId,
          kind: "customer",
          correlationId,
          causationId,
          to: customer.email,
          ...createCustomerEmail(order),
        },
        {
          orderId,
          kind: "shop",
          correlationId,
          causationId,
          to: isScenarioEmail(customer.email) ? customer.email : this.shopEmail,
          ...createShopEmail(order),
        },
      ],
    });
  }

  @OnEvent("OrderCancelled")
  async saveCancellationEmail(
    event: AppEvent<"OrderCancelled">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, reason, customer } = event.payload;
    if (!customer) {
      this.logger.warn({ orderId }, "Cancelled order has no customer to email");
      return;
    }

    await transaction.email.create({
      data: {
        orderId,
        kind: "cancellation",
        correlationId: event.correlationId,
        causationId: event.id,
        to: customer.email,
        ...createCancellationEmail({
          orderId,
          reason,
          customerName: customer.name,
        }),
      },
    });
  }
}
