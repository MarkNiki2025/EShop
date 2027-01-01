import { topicsSchema } from "@eshop/shared/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Operator } from "@/support/operator.js";
import { plentyProduct, Shop } from "@/support/shop.js";

let shop: Shop;
let operator: Operator;

beforeAll(async () => {
  shop = await Shop.open();
  operator = await Operator.signIn(shop);
});

afterAll(async () => {
  await shop?.close();
});

describe("live metrics", () => {
  it("sends the growing lag of a stopped service by itself", async () => {
    const finishedOrderId = await placeOrder();
    await shop.events.waitForEvent(finishedOrderId, "OrderConfirmed");
    await shop.waitUntilEverythingIsRead("inventory");
    await shop.services.stopOne("inventory");
    const lagBefore = await readLag();

    const stream = operator.readStream("/ops/topics/stream", 3);
    await placeOrder();
    await placeOrder();

    const [lastMessage] = (await stream).slice(-1);
    expect(findLag(lastMessage)).toBe(lagBefore + 2);
  });
});

async function placeOrder(): Promise<string> {
  const orderId = await shop.placeOrder({
    productId: plentyProduct.id,
    quantity: 1,
  });
  await shop.events.waitForEvent(orderId, "OrderCreated");
  return orderId;
}

async function readLag(): Promise<number> {
  const [message] = await operator.readStream("/ops/topics/stream", 1);
  return findLag(message);
}

function findLag(message: string | undefined): number {
  const topics = topicsSchema.parse(JSON.parse(message ?? "[]"));
  const group = topics
    .find(({ name }) => name === "orders.events")
    ?.groups.find(({ id }) => id === "inventory");
  if (!group) throw new Error("inventory does not read orders.events");
  return group.partitions.reduce((sum, { lag }) => sum + lag, 0);
}
