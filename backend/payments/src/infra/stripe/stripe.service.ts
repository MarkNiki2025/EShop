import { Injectable } from "@nestjs/common";
import Stripe from "stripe";

const REQUEST_TIMEOUT_MS = 3000;
const CURRENCY = "uah";

export interface StripeOptions {
  secretKey: string;
  webhookSecret: string;
  storefrontUrl: string;
}

export interface PaymentPageRequest {
  paymentId: string;
  orderId: string;
  amount: number;
  correlationId: string;
}

export interface PaymentPage {
  sessionId: string;
  url: string;
}

export interface PaidSession {
  kind: "paid";
  sessionId: string;
  correlationId: string | undefined;
}

export interface DeclinedPayment {
  kind: "declined";
  paymentId: string;
  correlationId: string | undefined;
}

export type PaymentNotice = PaidSession | DeclinedPayment;

export interface RefundRequest {
  paymentId: string;
  sessionId: string;
}

@Injectable()
export class StripeService {
  private readonly stripe: Stripe;

  constructor(private readonly options: StripeOptions) {
    this.stripe = new Stripe(options.secretKey, {
      timeout: REQUEST_TIMEOUT_MS,
      maxNetworkRetries: 0,
    });
  }

  async createPaymentPage({
    paymentId,
    orderId,
    amount,
    correlationId,
  }: PaymentPageRequest): Promise<PaymentPage> {
    const orderUrl = `${this.options.storefrontUrl}/orders/${orderId}`;
    const metadata = { paymentId, orderId, correlationId };
    const session = await this.stripe.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: CURRENCY,
              unit_amount: amount,
              product_data: { name: `EShop ${orderId.slice(0, 8)}` },
            },
          },
        ],
        metadata,
        payment_intent_data: { metadata },
        success_url: orderUrl,
        cancel_url: orderUrl,
      },
      { idempotencyKey: paymentId },
    );
    if (!session.url) {
      throw new Error(`Stripe returned no page for payment ${paymentId}`);
    }
    return { sessionId: session.id, url: session.url };
  }

  async closePaymentPage(sessionId: string): Promise<void> {
    const session = await this.stripe.checkout.sessions.retrieve(sessionId);
    if (session.status !== "open") return;
    await this.stripe.checkout.sessions.expire(sessionId);
  }

  async refundPayment({ paymentId, sessionId }: RefundRequest): Promise<void> {
    const session = await this.stripe.checkout.sessions.retrieve(sessionId);
    if (typeof session.payment_intent !== "string") {
      throw new Error(`Payment ${paymentId} has nothing to refund`);
    }
    await this.stripe.refunds.create(
      { payment_intent: session.payment_intent },
      { idempotencyKey: `refund-${paymentId}` },
    );
  }

  readPaymentNotice(body: Buffer, signature: string): PaymentNotice | null {
    const event = this.stripe.webhooks.constructEvent(
      body,
      signature,
      this.options.webhookSecret,
    );
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        return this.toPaidSession(event.data.object);
      case "payment_intent.payment_failed":
        return this.toDeclinedPayment(event.data.object);
      default:
        return null;
    }
  }

  private toPaidSession(session: Stripe.Checkout.Session): PaidSession | null {
    if (session.payment_status !== "paid") return null;
    return {
      kind: "paid",
      sessionId: session.id,
      correlationId: session.metadata?.correlationId,
    };
  }

  private toDeclinedPayment({
    metadata,
  }: Stripe.PaymentIntent): DeclinedPayment | null {
    if (!metadata.paymentId) return null;
    return {
      kind: "declined",
      paymentId: metadata.paymentId,
      correlationId: metadata.correlationId,
    };
  }
}
