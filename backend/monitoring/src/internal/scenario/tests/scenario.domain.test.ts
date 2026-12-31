import {
  createOrderRequestSchema,
  scenarioProducts,
} from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import {
  checkInvariants,
  createScenarioRequest,
  type RunOrder,
  type RunProgress,
  summarizeRun,
} from "@/internal/scenario/scenario.domain.js";

const startedAt = new Date("2026-12-31T10:00:00Z");
const finishedAt = new Date("2026-12-31T10:00:30Z");
const soon = new Date("2026-12-31T10:01:00Z");
const late = new Date("2026-12-31T10:06:00Z");
const finished: RunOrder = { isCreated: true, finishedAt, chargeCount: 1 };
const unfinished: RunOrder = {
  isCreated: true,
  finishedAt: null,
  chargeCount: 0,
};

function createProgress(change: Partial<RunProgress> = {}): RunProgress {
  const run = summarizeRun({ id: crypto.randomUUID(), startedAt }, [
    finished,
    unfinished,
  ]);
  return { run, doubleChargedCount: 0, sold: [], ...change };
}

function countViolations(progress: RunProgress, now: Date): number[] {
  return checkInvariants(progress, now).map(
    ({ violationCount }) => violationCount,
  );
}

describe("createScenarioRequest", () => {
  it("creates an order that the shop accepts", () => {
    const request = createScenarioRequest(crypto.randomUUID());
    expect(createOrderRequestSchema.safeParse(request).success).toBe(true);
  });
});

describe("summarizeRun", () => {
  it("is not finished while one order has no final state", () => {
    expect(createProgress().run).toMatchObject({
      orderCount: 2,
      createdCount: 2,
      finishedCount: 1,
      finishedAt: null,
    });
  });

  it("finishes with the last order", () => {
    const run = { id: crypto.randomUUID(), startedAt };
    const earlier = { ...finished, finishedAt: startedAt };
    expect(summarizeRun(run, [finished, earlier]).finishedAt).toBe(
      finishedAt.toISOString(),
    );
  });
});

describe("checkInvariants", () => {
  it("does not blame orders that are still in progress", () => {
    expect(countViolations(createProgress(), soon)).toEqual([0, 0, 0]);
  });

  it("counts orders without a final state after five minutes", () => {
    expect(countViolations(createProgress(), late)).toEqual([0, 1, 0]);
  });

  it("counts a product sold more than it was in stock", () => {
    const [, lastUnits] = scenarioProducts;
    const sellUnits = (quantity: number) =>
      createProgress({ sold: [{ productId: lastUnits.id, quantity }] });
    expect(countViolations(sellUnits(lastUnits.stock), soon)).toEqual([
      0, 0, 0,
    ]);
    expect(countViolations(sellUnits(lastUnits.stock + 1), soon)).toEqual([
      1, 0, 0,
    ]);
  });

  it("counts orders paid twice", () => {
    const progress = createProgress({ doubleChargedCount: 2 });
    expect(countViolations(progress, soon)).toEqual([0, 0, 2]);
  });
});
