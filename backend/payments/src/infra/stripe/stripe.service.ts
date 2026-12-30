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
  sessionId: string;
  correlationId: string | undefined;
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
        metadata: { paymentId, orderId, correlationId },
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

  readPaidSession(body: Buffer, signature: string): PaidSession | null {
    const event = this.stripe.webhooks.constructEvent(
      body,
      signature,
      this.options.webhookSecret,
    );
    if (
      event.type !== "checkout.session.completed" &&
      event.type !== "checkout.session.async_payment_succeeded"
    ) {
      return null;
    }
    const session = event.data.object;
    if (session.payment_status !== "paid") return null;
    return {
      sessionId: session.id,
      correlationId: session.metadata?.correlationId,
    };
  }
}
