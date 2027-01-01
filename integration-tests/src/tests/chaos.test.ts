import { setTimeout } from "node:timers/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { limitedProduct, Shop } from "@/support/shop.js";
import { waitUntil } from "@/support/wait-until.js";

const ORDER_COUNT = 500;
const FINISH_TIMEOUT_MS = 240_000;
const DOWNTIME_MS = 3_000;

interface ProductUnits {
  id: string;
  stock: number;
  total: number;
}

let shop: Shop;

beforeAll(async () => {
  shop = await Shop.open();
});

afterAll(async () => {
  await shop?.close();
});

describe("500 orders with failures", () => {
  it(
    "finishes every order without negative stock or double charges",
    async () => {
      await refillLimitedProduct();
      const unitsBefore = await readProductUnits();
      const deadLettersBefore = shop.events.readDeadLetters().length;
      await shop.changeChaos({
        paymentFailureRate: 0.35,
        paymentDelayMs: 1_000,
        duplicateRate: 0.3,
        outOfOrderRate: 0.2,
      });

      await shop.startScenario(ORDER_COUNT);
      await waitForFinishedOrders(10);
      await shop.services.killOne("inventory");
      await setTimeout(DOWNTIME_MS);
      await shop.services.startOne("inventory");
      await waitForFinishedOrders(100);
      await shop.services.killOne("payments");
      await shop.services.stopOne("orders");
      await setTimeout(DOWNTIME_MS);
      await Promise.all([
        shop.services.startOne("payments"),
        shop.services.startOne("orders"),
      ]);
      await waitForFinishedOrders(ORDER_COUNT);
      await shop.changeChaos({});
      for (const name of ["orders", "payments", "inventory"] as const) {
        await shop.waitUntilEverythingIsRead(name);
      }

      const { invariants } = await shop.readScenario();
      expect(invariants).toHaveLength(3);
      expect(invariants.map(({ violationCount }) => violationCount)).toEqual([
        0, 0, 0,
      ]);
      expect(await readUnfinishedOrders()).toEqual([]);
      const unitsAfter = await readProductUnits();
      expect(unitsAfter.map(({ total }) => total)).toEqual(
        unitsBefore.map(({ total }) => total),
      );
      expect(unitsAfter.every(({ stock }) => stock >= 0)).toBe(true);
      expect(await readWrongCharges()).toEqual([]);
      expect(shop.events.readDeadLetters()).toHaveLength(deadLettersBefore);
    },
    FINISH_TIMEOUT_MS + 60_000,
  );
});

async function waitForFinishedOrders(count: number): Promise<void> {
  await waitUntil(
    async () => {
      const { lastRun } = await shop.readScenario();
      return lastRun && lastRun.finishedCount >= count ? true : undefined;
    },
    {
      description: `${count} finished orders`,
      timeoutMs: FINISH_TIMEOUT_MS,
    },
  );
}

async function readScenarioOrderIds(): Promise<string[]> {
  const rows = await shop.query<{ orderId: string }>(
    "monitoring",
    `SELECT "orderId" FROM chaos_run_orders`,
  );
  return rows.map(({ orderId }) => orderId);
}

async function readUnfinishedOrders(): Promise<unknown[]> {
  const orderIds = await readScenarioOrderIds();
  const orders = await shop.query<{ id: string; status: string }>(
    "orders",
    "SELECT id, status FROM orders WHERE id = ANY($1)",
    [orderIds],
  );
  expect(orders).toHaveLength(ORDER_COUNT);
  return orders.filter(
    ({ status }) => status !== "confirmed" && status !== "cancelled",
  );
}

async function refillLimitedProduct(): Promise<void> {
  await shop.query(
    "inventory",
    "UPDATE products SET stock = $1 WHERE id = $2",
    [limitedProduct.stock, limitedProduct.id],
  );
}

async function readProductUnits(): Promise<ProductUnits[]> {
  return shop.query<ProductUnits>(
    "inventory",
    `SELECT
       product.id,
       product.stock,
       (product.stock + COALESCE(SUM(reservation.quantity), 0))::int AS total
     FROM products AS product
     LEFT JOIN reservations AS reservation
       ON reservation."productId" = product.id
       AND reservation."releasedAt" IS NULL
     GROUP BY product.id
     ORDER BY product.id`,
  );
}

async function readWrongCharges(): Promise<unknown[]> {
  const confirmed = await shop.query<{ id: string }>(
    "orders",
    "SELECT id FROM orders WHERE status = 'confirmed' ORDER BY id",
  );
  const charged = await shop.query<{ orderId: string }>(
    "payments",
    `SELECT "orderId" FROM payments WHERE status = 'succeeded' ORDER BY "orderId"`,
  );
  const confirmedIds = confirmed.map(({ id }) => id);
  const chargedIds = charged.map(({ orderId }) => orderId);
  return [
    ...confirmedIds.filter((id) => !chargedIds.includes(id)),
    ...chargedIds.filter((id) => !confirmedIds.includes(id)),
    ...chargedIds.filter((id, index) => chargedIds.indexOf(id) !== index),
  ];
}
