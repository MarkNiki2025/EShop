import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { limitedProduct, plentyProduct, Shop } from "@/support/shop.js";

let shop: Shop;

beforeAll(async () => {
  shop = await Shop.open();
});

afterAll(async () => {
  await shop?.close();
});

describe("order through every service", () => {
  it("confirms a paid order with one unbroken chain of events", async () => {
    const orderId = await shop.placeOrder({
      productId: plentyProduct.id,
      quantity: 2,
    });

    await shop.events.waitForEvent(orderId, "OrderConfirmed");
    await shop.events.waitForEvent(orderId, "EmailSent");

    const events = shop.events.readOrderEvents(orderId);
    expect(events.map(({ type }) => type)).toEqual(
      expect.arrayContaining([
        "CreateOrder",
        "OrderCreated",
        "StockReserved",
        "PaymentRequested",
        "PaymentLinkCreated",
        "PaymentSucceeded",
        "OrderConfirmed",
      ]),
    );
    expect(new Set(events.map(({ correlationId }) => correlationId)).size).toBe(
      1,
    );
    const ids = new Set(events.map(({ id }) => id));
    const causes = events
      .filter(({ type }) => type !== "CreateOrder")
      .map(({ causationId }) => causationId);
    expect(causes.every((cause) => cause !== null && ids.has(cause))).toBe(
      true,
    );
  });

  it("cancels an order without enough stock and asks for no payment", async () => {
    const stockBefore = await shop.readStock(limitedProduct.id);

    const orderId = await shop.placeOrder({
      productId: limitedProduct.id,
      quantity: limitedProduct.stock + 1,
    });

    const { payload } = await shop.events.waitForEvent(
      orderId,
      "OrderCancelled",
    );
    expect(payload.reason).toBe("OUT_OF_STOCK");
    expect(shop.events.readOrderEventTypes(orderId)).not.toContain(
      "PaymentRequested",
    );
    expect(await shop.readStock(limitedProduct.id)).toBe(stockBefore);
  });

  it("cancels an order with a declined payment and returns the stock", async () => {
    const stockBefore = await shop.readStock(limitedProduct.id);
    await shop.changeChaos({ paymentFailureRate: 1 });

    const orderId = await shop.placeOrder({
      productId: limitedProduct.id,
      quantity: 2,
    });

    const { payload } = await shop.events.waitForEvent(
      orderId,
      "OrderCancelled",
    );
    await shop.events.waitForEvent(orderId, "StockReleased");
    await shop.changeChaos({});
    expect(payload.reason).toBe("PAYMENT_FAILED");
    expect(await shop.readStock(limitedProduct.id)).toBe(stockBefore);
  });

  it("cancels an unpaid order after its time and refunds late money", async () => {
    const stockBefore = await shop.readStock(limitedProduct.id);
    const orderId = await shop.placeUnpaidOrder({
      productId: limitedProduct.id,
      quantity: 2,
    });
    expect(await shop.readStock(limitedProduct.id)).toBe(stockBefore - 2);

    await shop.query(
      "orders",
      `UPDATE orders SET "expiresAt" = now() - interval '1 second' WHERE id = $1`,
      [orderId],
    );
    const { payload } = await shop.events.waitForEvent(
      orderId,
      "OrderCancelled",
    );
    await shop.events.waitForEvent(orderId, "StockReleased");
    expect(payload.reason).toBe("PAYMENT_TIMEOUT");
    expect(await shop.readStock(limitedProduct.id)).toBe(stockBefore);

    await shop.waitUntilEverythingIsRead("payments");
    const [payment] = await shop.query<{ sessionId: string }>(
      "payments",
      `SELECT "sessionId" FROM payments WHERE "orderId" = $1`,
      [orderId],
    );
    if (!payment) throw new Error("The order has no payment");
    await shop.sendStripePayment(payment.sessionId);
    await shop.sendStripePayment(payment.sessionId);

    await shop.events.waitForEvent(orderId, "PaymentRefunded");
    await shop.waitUntilEverythingIsRead("orders");
    const types = shop.events.readOrderEventTypes(orderId);
    expect(types).not.toContain("OrderConfirmed");
    expect(types.filter((type) => type === "PaymentRefunded")).toHaveLength(1);
  });

  it("sells the last units to only one of two orders", async () => {
    const stock = await shop.readStock(limitedProduct.id);
    const item = { productId: limitedProduct.id, quantity: stock };

    const orderIds = await Promise.all([
      shop.placeOrder(item),
      shop.placeOrder(item),
    ]);

    const results = await Promise.all(
      orderIds.map((orderId) =>
        Promise.race([
          shop.events
            .waitForEvent(orderId, "OrderConfirmed")
            .then(() => "confirmed"),
          shop.events
            .waitForEvent(orderId, "OrderCancelled")
            .then(({ payload }) => payload.reason),
        ]),
      ),
    );
    expect(results.toSorted()).toEqual(["OUT_OF_STOCK", "confirmed"]);
    expect(await shop.readStock(limitedProduct.id)).toBe(0);
  });
});
