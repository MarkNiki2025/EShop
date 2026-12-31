import { randomUUID } from "node:crypto";
import type { AppEvent } from "@eshop/shared/contracts";
import {
  ChaosSettingsService,
  createEvent,
  OnEvent,
  OutboxService,
} from "@eshop/shared/kafka";
import { Injectable, Logger } from "@nestjs/common";
import type {
  Payment,
  PaymentStatus,
  Prisma,
} from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import {
  type DeclinedPayment,
  type PaidSession,
  type PaymentPage,
  StripeService,
} from "@/infra/stripe/stripe.service.js";
import {
  chooseActionAfterCancellation,
  chooseActionAfterMoney,
} from "./payment.domain.js";

interface EventOrigin {
  correlationId: string;
  causationId: string | null;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly stripe: StripeService,
    private readonly chaos: ChaosSettingsService,
  ) {}

  @OnEvent("PaymentRequested")
  async startPayment(
    event: AppEvent<"PaymentRequested">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId, paymentId, amount, isSimulated } = event.payload;
    const { correlationId } = event;
    const { sessionId, url } = isSimulated
      ? this.createSimulatedPage(paymentId)
      : await this.stripe.createPaymentPage({
          paymentId,
          orderId,
          amount,
          correlationId,
        });

    await transaction.payment.create({
      data: {
        id: paymentId,
        orderId,
        amount,
        sessionId,
        requestEventId: event.id,
        correlationId,
        autoPayAt: isSimulated ? this.calculateAutoPayTime() : null,
      },
    });
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("PaymentLinkCreated", { orderId, paymentId, url }),
    );
  }

  @OnEvent("CancelPayment")
  async cancelPayment(
    event: AppEvent<"CancelPayment">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { orderId } = event.payload;
    const payment = await transaction.payment.findFirst({ where: { orderId } });
    if (!payment) {
      this.logger.warn({ orderId }, "No payment to cancel");
      return;
    }

    switch (chooseActionAfterCancellation(payment.status)) {
      case "close":
        await this.closePayment(payment, transaction);
        break;
      case "refund":
        await this.refundPayment(
          payment,
          { correlationId: event.correlationId, causationId: event.id },
          transaction,
        );
        break;
    }
  }

  async acceptMoney({
    sessionId,
    correlationId = randomUUID(),
  }: PaidSession): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      const payment = await transaction.payment.findUnique({
        where: { sessionId },
      });
      if (!payment) {
        this.logger.warn({ sessionId }, "Money for an unknown payment");
        return;
      }

      const origin = { correlationId, causationId: payment.requestEventId };
      switch (chooseActionAfterMoney(payment.status)) {
        case "confirm":
          await this.confirmPayment(payment, origin, transaction);
          break;
        case "refund":
          await this.refundPayment(payment, origin, transaction);
          break;
      }
    });
  }

  async failPayment({
    paymentId,
    correlationId = randomUUID(),
  }: DeclinedPayment): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      const [payment] = await transaction.payment.updateManyAndReturn({
        where: { id: paymentId, status: "pending" },
        data: { status: "failed" },
      });
      if (!payment) return;

      const { orderId, requestEventId: causationId } = payment;
      await this.outbox.add(
        transaction,
        orderId,
        createEvent(
          "PaymentFailed",
          { orderId, paymentId },
          { correlationId, causationId },
        ),
      );
    });
  }

  private createSimulatedPage(paymentId: string): PaymentPage {
    return {
      sessionId: `simulated_${paymentId}`,
      url: `https://payment.invalid/${paymentId}`,
    };
  }

  private calculateAutoPayTime(): Date {
    return new Date(Date.now() + this.chaos.getSettings().paymentDelayMs);
  }

  private async confirmPayment(
    payment: Payment,
    origin: EventOrigin,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { id: paymentId, orderId } = payment;
    await this.changeStatus(payment, "succeeded", transaction);
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("PaymentSucceeded", { orderId, paymentId }, origin),
    );
  }

  private async closePayment(
    payment: Payment,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    await this.changeStatus(payment, "cancelled", transaction);
    if (payment.sessionId && !payment.autoPayAt) {
      await this.stripe.closePaymentPage(payment.sessionId);
    }
  }

  private async refundPayment(
    payment: Payment,
    origin: EventOrigin,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { id: paymentId, orderId, amount, sessionId, autoPayAt } = payment;
    if (!sessionId) throw new Error(`Payment ${paymentId} has no Stripe page`);

    await this.changeStatus(payment, "refunded", transaction);
    if (!autoPayAt) {
      await this.stripe.refundPayment({ paymentId, sessionId });
    }
    await this.outbox.add(
      transaction,
      orderId,
      createEvent("PaymentRefunded", { orderId, paymentId, amount }, origin),
    );
  }

  private async changeStatus(
    { id, status: currentStatus }: Payment,
    status: PaymentStatus,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    await transaction.payment.update({
      where: { id, status: currentStatus },
      data: { status },
    });
  }
}
