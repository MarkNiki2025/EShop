import { randomUUID } from "node:crypto";
import type { AppEvent } from "@eshop/shared/contracts";
import { createEvent, OnEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable, Logger } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import {
  type PaidSession,
  StripeService,
} from "@/infra/stripe/stripe.service.js";

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly stripe: StripeService,
  ) {}

  @OnEvent("PaymentRequested")
  async startPayment(
    event: AppEvent<"PaymentRequested">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, paymentId, amount } = event.payload;
    const { sessionId, url } = await this.stripe.createPaymentPage({
      paymentId,
      orderId,
      amount,
      correlationId: event.correlationId,
    });

    await transaction.payment.create({
      data: { id: paymentId, orderId, amount, sessionId },
    });
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("PaymentLinkCreated", { orderId, paymentId, url }),
    );
  }

  async confirmPayment({
    sessionId,
    correlationId = randomUUID(),
  }: PaidSession): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      const { count } = await transaction.payment.updateMany({
        where: { sessionId, status: "pending" },
        data: { status: "succeeded" },
      });
      if (count === 0) {
        this.logger.warn({ sessionId }, "No pending payment");
        return;
      }

      const { id: paymentId, orderId } =
        await transaction.payment.findUniqueOrThrow({ where: { sessionId } });
      await this.outbox.add(
        transaction,
        orderId,
        createEvent(
          "PaymentSucceeded",
          { orderId, paymentId },
          { correlationId },
        ),
      );
    });
  }
}
