import { describe, expect, it } from "vitest";
import { findRetryDelay } from "@/kafka/consumer/retry-delay.js";

describe("findRetryDelay", () => {
  it("doubles the delay after every failed attempt", () => {
    const delays = [1, 2, 3, 4, 5].map(findRetryDelay);
    expect(delays).toEqual([1000, 2000, 4000, 8000, 16000]);
  });

  it("returns nothing when the retries are used up", () => {
    expect(findRetryDelay(6)).toBeUndefined();
  });
});
