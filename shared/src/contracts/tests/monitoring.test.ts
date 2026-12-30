import { describe, expect, it } from "vitest";
import {
  kafkaMessageSchema,
  pageCursorSchema,
} from "@/contracts/monitoring.js";

const brokenMessage = {
  position: 42,
  topic: "orders.events",
  partition: 3,
  offset: "128",
  key: null,
  event: null,
  rawValue: "{not json",
  receivedAt: "2026-12-30T12:00:00.000Z",
  service: null,
  isDuplicate: false,
  error: "Invalid JSON",
};

describe("kafkaMessageSchema", () => {
  it("accepts a message whose event cannot be read", () => {
    expect(kafkaMessageSchema.safeParse(brokenMessage).success).toBe(true);
  });

  it("rejects an unreadable message without its raw value or error", () => {
    const withoutRawValue = { ...brokenMessage, rawValue: null };
    const withoutError = { ...brokenMessage, error: null };

    expect(kafkaMessageSchema.safeParse(withoutRawValue).success).toBe(false);
    expect(kafkaMessageSchema.safeParse(withoutError).success).toBe(false);
  });
});

describe("pageCursorSchema", () => {
  it("accepts the first page and one direction, but not both", () => {
    expect(pageCursorSchema.safeParse({}).success).toBe(true);
    expect(pageCursorSchema.safeParse({ after: 42 }).success).toBe(true);
    expect(pageCursorSchema.safeParse({ before: 42 }).success).toBe(true);
    expect(pageCursorSchema.safeParse({ before: 42, after: 40 }).success).toBe(
      false,
    );
  });
});
