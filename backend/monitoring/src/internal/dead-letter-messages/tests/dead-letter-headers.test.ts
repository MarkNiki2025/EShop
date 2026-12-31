import { describe, expect, it } from "vitest";
import {
  readFailure,
  UNKNOWN_ERROR,
  UNKNOWN_GROUP,
} from "@/internal/dead-letter-messages/dead-letter-headers.js";

const queued = { partition: 0, offset: "7", timestamp: "1798713600000" };
const headers = {
  "original-topic": Buffer.from("orders.events"),
  "original-partition": Buffer.from("4"),
  "original-offset": Buffer.from("120"),
  "consumer-group": Buffer.from("inventory"),
  error: Buffer.from("Product not found"),
  attempts: Buffer.from("6"),
  "failed-at": Buffer.from("2026-12-31T10:00:00.000Z"),
};

describe("readFailure", () => {
  it("reads where, why and when the message failed", () => {
    expect(readFailure({ ...queued, headers })).toEqual({
      partition: 4,
      offset: 120n,
      consumerGroup: "inventory",
      error: "Product not found",
      attempts: 6,
      failedAt: new Date("2026-12-31T10:00:00.000Z"),
    });
  });

  it("describes an empty error", () => {
    const failure = readFailure({
      ...queued,
      headers: { ...headers, error: Buffer.from("") },
    });
    expect(failure.error).toBe(UNKNOWN_ERROR);
  });

  it("uses the place in the queue when there are no headers", () => {
    expect(readFailure(queued)).toEqual({
      partition: 0,
      offset: 7n,
      consumerGroup: UNKNOWN_GROUP,
      error: UNKNOWN_ERROR,
      attempts: 1,
      failedAt: new Date(1798713600000),
    });
  });

  it("ignores headers that cannot be read", () => {
    const failure = readFailure({
      ...queued,
      headers: {
        ...headers,
        "original-partition": "",
        "original-offset": "-1",
        attempts: "0",
        "failed-at": "yesterday",
      },
    });
    expect(failure).toMatchObject({
      partition: 0,
      offset: 7n,
      attempts: 1,
      failedAt: new Date(1798713600000),
    });
  });
});
