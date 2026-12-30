import Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { StripeService } from "@/infra/stripe/stripe.service.js";

const webhookSecret = "whsec_test";
const service = new StripeService({
  secretKey: "sk_test_fake",
  webhookSecret,
  storefrontUrl: "http://localhost:4000",
});

function createWebhook(type: string, paymentStatus: string) {
  return signWebhook(type, {
    id: "cs_test_1",
    object: "checkout.session",
    payment_status: paymentStatus,
    metadata: { correlationId: "trace-1" },
  });
}

function signWebhook(type: string, object: object) {
  const payload = JSON.stringify({
    id: "evt_1",
    object: "event",
    type,
    data: { object },
  });
  const signature = new Stripe(
    "sk_test_fake",
  ).webhooks.generateTestHeaderString({ payload, secret: webhookSecret });
  return { body: Buffer.from(payload), signature };
}

describe("StripeService.readPaymentNotice", () => {
  it("returns the session of a paid checkout", () => {
    const { body, signature } = createWebhook(
      "checkout.session.completed",
      "paid",
    );
    expect(service.readPaymentNotice(body, signature)).toEqual({
      kind: "paid",
      sessionId: "cs_test_1",
      correlationId: "trace-1",
    });
  });

  it("ignores a completed checkout that is not paid yet", () => {
    const { body, signature } = createWebhook(
      "checkout.session.completed",
      "unpaid",
    );
    expect(service.readPaymentNotice(body, signature)).toBeNull();
  });

  it("returns our payment when the card is declined", () => {
    const { body, signature } = signWebhook("payment_intent.payment_failed", {
      id: "pi_1",
      object: "payment_intent",
      metadata: { paymentId: "payment-1", correlationId: "trace-1" },
    });
    expect(service.readPaymentNotice(body, signature)).toEqual({
      kind: "declined",
      paymentId: "payment-1",
      correlationId: "trace-1",
    });
  });

  it("rejects a body changed after signing", () => {
    const { signature } = createWebhook("checkout.session.completed", "unpaid");
    const { body } = createWebhook("checkout.session.completed", "paid");
    expect(() => service.readPaymentNotice(body, signature)).toThrow();
  });
});
