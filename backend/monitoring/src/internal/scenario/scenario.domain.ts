import { randomInt } from "node:crypto";
import {
  type ChaosRun,
  type CreateOrderRequest,
  createScenarioEmail,
  type Invariant,
  scenarioProducts,
} from "@eshop/shared/contracts";

const STUCK_AFTER_MS = 5 * 60_000;
const LARGEST_QUANTITY = 3;

export interface RunOrder {
  isCreated: boolean;
  finishedAt: Date | null;
  chargeCount: number;
}

export interface SoldProduct {
  productId: string;
  quantity: number;
}

export interface RunProgress {
  run: ChaosRun;
  doubleChargedCount: number;
  sold: SoldProduct[];
}

export function createScenarioRequest(orderId: string): CreateOrderRequest {
  const product = scenarioProducts[randomInt(scenarioProducts.length)];
  if (!product) throw new Error("The scenario has no products");
  return {
    items: [
      { productId: product.id, quantity: randomInt(1, LARGEST_QUANTITY + 1) },
    ],
    customer: {
      name: "Scenario customer",
      email: createScenarioEmail(orderId),
      phone: "+380000000000",
      address: "Scenario address",
    },
  };
}

export function summarizeRun(
  { id, startedAt }: { id: string; startedAt: Date },
  orders: RunOrder[],
): ChaosRun {
  const finishTimes = orders.flatMap(({ finishedAt }) =>
    finishedAt ? [finishedAt.getTime()] : [],
  );
  const isFinished = finishTimes.length === orders.length;
  return {
    id,
    startedAt: startedAt.toISOString(),
    finishedAt: isFinished
      ? new Date(Math.max(...finishTimes)).toISOString()
      : null,
    orderCount: orders.length,
    createdCount: orders.filter(({ isCreated }) => isCreated).length,
    finishedCount: finishTimes.length,
  };
}

export function checkInvariants(
  { run, doubleChargedCount, sold }: RunProgress,
  now: Date,
): Invariant[] {
  const checkedAt = now.toISOString();
  return [
    {
      name: "stock-not-negative",
      violationCount: countOversoldProducts(sold),
      checkedAt,
    },
    {
      name: "every-order-finished",
      violationCount: countStuckOrders(run, now),
      checkedAt,
    },
    { name: "no-double-charge", violationCount: doubleChargedCount, checkedAt },
  ];
}

function countOversoldProducts(sold: SoldProduct[]): number {
  return scenarioProducts.filter(({ id, stock }) =>
    sold.some(
      ({ productId, quantity }) => productId === id && quantity > stock,
    ),
  ).length;
}

function countStuckOrders(
  { startedAt, orderCount, finishedCount }: ChaosRun,
  now: Date,
): number {
  const runTimeMs = now.getTime() - new Date(startedAt).getTime();
  return runTimeMs > STUCK_AFTER_MS ? orderCount - finishedCount : 0;
}
