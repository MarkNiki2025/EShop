import { Subject } from "rxjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signalChanges } from "@/common/live-stream.js";

const signal = { type: "changed", data: {} };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("signalChanges", () => {
  it("joins a burst of changes and still signals the last one", () => {
    const changes = new Subject<void>();
    const received: unknown[] = [];
    signalChanges(changes).subscribe((message) => received.push(message));

    for (let count = 0; count < 100; count += 1) changes.next();
    expect(received).toEqual([signal]);

    vi.advanceTimersByTime(1_000);
    expect(received).toEqual([signal, signal]);

    vi.advanceTimersByTime(10_000);
    expect(received).toHaveLength(2);
  });

  it("keeps a quiet stream open and ends it together with the source", () => {
    const changes = new Subject<void>();
    const received: unknown[] = [];
    const complete = vi.fn();
    signalChanges(changes).subscribe({
      next: (message) => received.push(message),
      complete,
    });

    vi.advanceTimersByTime(25_000);
    expect(received).toEqual([{ comment: "heartbeat" }]);

    changes.complete();
    expect(complete).toHaveBeenCalledOnce();
  });
});
