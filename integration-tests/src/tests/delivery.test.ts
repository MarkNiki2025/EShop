import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { plentyProduct, Shop } from "@/support/shop.js";
import { waitUntil } from "@/support/wait-until.js";

const item = { productId: plentyProduct.id, quantity: 1 };

let shop: Shop;

beforeAll(async () => {
  shop = await Shop.open();
});

afterAll(async () => {
  await shop?.close();
});

describe("delivery guarantees", () => {
  it("changes nothing when every event of an order comes again", async () => {
    const orderId = await shop.placeOrder(item);
    await shop.events.waitForEvent(orderId, "OrderConfirmed");
    await shop.events.waitForEvent(orderId, "EmailSent");
    await readEverything();
    const events = shop.events.readOrderEvents(orderId);
    const stockBefore = await shop.readStock(item.productId);

    for (const event of events) await shop.publish(event);
    await waitUntil(
      () =>
        shop.events.readOrderEvents(orderId).length >= events.length * 2
          ? true
          : undefined,
      { description: "the repeated events" },
    );
    await readEverything();

    const ids = new Set(
      shop.events.readOrderEvents(orderId).map(({ id }) => id),
    );
    expect(ids).toEqual(new Set(events.map(({ id }) => id)));
    expect(await shop.readStock(item.productId)).toBe(stockBefore);
    expect(
      await shop.query(
        "payments",
        `SELECT id FROM payments WHERE "orderId" = $1`,
        [orderId],
      ),
    ).toHaveLength(1);
  });

  it("sends a saved event after the service was killed before sending it", async () => {
    await shop.changeChaos({ outOfOrderRate: 1 });
    const orderId = await shop.placeOrder(item);
    await waitUntil(
      async () => {
        const [order] = await shop.query(
          "orders",
          "SELECT id FROM orders WHERE id = $1",
          [orderId],
        );
        return order;
      },
      { description: "the saved order" },
    );
    await shop.services.killOne("orders");

    const unsent = await shop.query(
      "orders",
      `SELECT "eventId" FROM outbox WHERE key = $1 AND "sentAt" IS NULL`,
      [orderId],
    );
    expect(unsent).toHaveLength(1);
    expect(shop.events.readOrderEventTypes(orderId)).toEqual(["CreateOrder"]);

    await shop.changeChaos({});
    await shop.services.startOne("orders");
    await shop.events.waitForEvent(orderId, "OrderConfirmed");
  });

  it("moves a broken message aside and continues with the same partition", async () => {
    const command = shop.createOrderCommand(item);
    const { orderId } = command.payload;
    await shop.publishRaw({
      topic: "orders.commands",
      key: orderId,
      value: "{ not json",
    });
    await shop.publish(command);

    const deadLetter = await shop.events.waitForDeadLetter(orderId);
    await shop.events.waitForEvent(orderId, "OrderConfirmed");
    expect(deadLetter).toMatchObject({
      topic: "orders.commands.dlq",
      value: "{ not json",
      headers: { "original-topic": "orders.commands", attempts: "1" },
    });
  });

  it("moves an unknown version to the dead letters without retries", async () => {
    const command = { ...shop.createOrderCommand(item), version: 99 };
    const { orderId } = command.payload;

    await shop.publish(command);

    const deadLetter = await shop.events.waitForDeadLetter(orderId);
    expect(deadLetter.headers).toMatchObject({ attempts: "1" });
    expect(deadLetter.headers.error).toContain("Unknown version 99");
    expect(shop.events.readOrderEventTypes(orderId)).not.toContain(
      "OrderCreated",
    );
  });

  it("still understands an old version of an event", async () => {
    const orderId = await shop.placeUnpaidOrder(item);

    await shop.publishRaw({
      topic: "orders.events",
      key: orderId,
      value: JSON.stringify({
        id: randomUUID(),
        type: "OrderCancelled",
        version: 1,
        occurredAt: new Date().toISOString(),
        correlationId: randomUUID(),
        causationId: null,
        payload: { orderId, reason: "PAYMENT_TIMEOUT" },
      }),
    });

    await shop.events.waitForEvent(orderId, "StockReleased");
    expect(
      shop.events.readDeadLetters().filter(({ key }) => key === orderId),
    ).toEqual([]);
  });
});

async function readEverything(): Promise<void> {
  for (const name of ["orders", "inventory", "payments"] as const) {
    await shop.waitUntilEverythingIsRead(name);
  }
}
