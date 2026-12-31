import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { calmChaosSettings } from "@/contracts/monitoring.js";
import type { ChaosSettingsService } from "@/kafka/chaos/chaos-settings.service.js";
import { DeliveryChaosService } from "@/kafka/chaos/delivery-chaos.service.js";

function createChaos(outOfOrderRate: number): DeliveryChaosService {
  const settings = { ...calmChaosSettings, outOfOrderRate };
  return new DeliveryChaosService({
    getSettings: () => settings,
  } as ChaosSettingsService);
}

describe("DeliveryChaosService", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("never postpones when the rate is zero", () => {
    expect(createChaos(0).shouldPostpone(1n)).toBe(false);
  });

  it("postpones a row once, even when every row is chosen", () => {
    const chaos = createChaos(1);
    expect(chaos.shouldPostpone(1n)).toBe(true);
    expect(chaos.shouldPostpone(1n)).toBe(true);
    vi.advanceTimersByTime(2_000);
    expect(chaos.shouldPostpone(1n)).toBe(false);
  });
});
