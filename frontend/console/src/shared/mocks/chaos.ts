import type {
  ChaosRun,
  ChaosRunRequest,
  ChaosSettings,
  ChaosState,
} from "@eshop/shared/contracts";
import { createMockId } from "@/shared/mocks/mock-id";
import { hasStoppedMockService } from "@/shared/mocks/services";

const CREATED_PER_SECOND = 60;
const FINISHED_PER_SECOND = 40;

let settings: ChaosSettings = {
  paymentFailureRate: 0,
  paymentDelayMs: 0,
  duplicateRate: 0,
  outOfOrderRate: 0,
};
let lastRun: ChaosRun | null = null;
let advancedAt = 0;

export function getMockChaos(): ChaosState {
  advanceRun();
  const checkedAt = new Date().toISOString();
  return {
    isEnabled: true,
    settings,
    lastRun,
    invariants: [
      { name: "stock-not-negative", violationCount: 0, checkedAt },
      { name: "every-order-finished", violationCount: 0, checkedAt },
      { name: "no-double-charge", violationCount: 0, checkedAt },
    ],
  };
}

export function changeMockChaosSettings(newSettings: ChaosSettings): void {
  settings = newSettings;
}

export function startMockRun({ orderCount }: ChaosRunRequest): void {
  advancedAt = Date.now();
  lastRun = {
    id: createMockId(),
    startedAt: new Date().toISOString(),
    finishedAt: null,
    orderCount,
    createdCount: 0,
    finishedCount: 0,
  };
}

function advanceRun(): void {
  if (!lastRun || lastRun.finishedAt) {
    return;
  }

  const seconds = (Date.now() - advancedAt) / 1_000;
  advancedAt = Date.now();
  const { orderCount } = lastRun;
  const createdCount = Math.min(
    orderCount,
    Math.ceil(lastRun.createdCount + seconds * CREATED_PER_SECOND),
  );
  const finishedCount = hasStoppedMockService()
    ? lastRun.finishedCount
    : Math.min(
        createdCount,
        Math.ceil(lastRun.finishedCount + seconds * FINISHED_PER_SECOND),
      );
  lastRun = {
    ...lastRun,
    createdCount,
    finishedCount,
    finishedAt: finishedCount === orderCount ? new Date().toISOString() : null,
  };
}
