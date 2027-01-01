import { NEVER } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { repeatWhileWatched } from "@/common/repeat-while-watched.js";

const INTERVAL_MS = 1_000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("repeatWhileWatched", () => {
  it("continues after a failed load", async () => {
    const error = new Error("Kafka does not answer");
    const load = vi
      .fn<() => Promise<number>>()
      .mockResolvedValueOnce(1)
      .mockRejectedValueOnce(error)
      .mockResolvedValue(3);
    const onError = vi.fn();
    const values: number[] = [];

    const subscription = repeatWhileWatched({
      load,
      intervalMs: INTERVAL_MS,
      until: NEVER,
      onError,
    }).subscribe((value) => values.push(value));
    await vi.advanceTimersByTimeAsync(INTERVAL_MS * 2);
    subscription.unsubscribe();

    expect(values).toEqual([1, 3]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
  });

  it("loads once for all watchers and stops without them", async () => {
    const load = vi.fn(async () => 1);
    const data = repeatWhileWatched({
      load,
      intervalMs: INTERVAL_MS,
      until: NEVER,
      onError: vi.fn(),
    });

    const first = data.subscribe();
    await vi.advanceTimersByTimeAsync(0);
    const receive = vi.fn();
    const second = data.subscribe(receive);
    expect(receive).toHaveBeenCalledWith(1);
    expect(load).toHaveBeenCalledTimes(1);

    first.unsubscribe();
    second.unsubscribe();
    await vi.advanceTimersByTimeAsync(INTERVAL_MS * 5);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
