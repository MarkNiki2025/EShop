import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  readEventDetails,
  readMessageContent,
} from "@/internal/kafka-messages/kafka-message.domain.js";

const orderId = randomUUID();
const createEvent = (changes: object = {}) => ({
  id: randomUUID(),
  type: "StockReserved",
  version: 1,
  occurredAt: "2026-12-30T10:00:00.000Z",
  correlationId: "request-1",
  causationId: null,
  payload: { orderId },
  ...changes,
});
const toValue = (event: object) => Buffer.from(JSON.stringify(event));

describe("readMessageContent", () => {
  it("reads a valid event without an error", () => {
    const event = createEvent();
    expect(readMessageContent(toValue(event))).toEqual({
      event,
      rawValue: null,
      error: null,
    });
  });

  it.each([
    ["an unknown version", { version: 9 }, "Unknown version 9"],
    ["an unknown type", { type: "constructor" }, "Unknown event type"],
    ["a wrong payload", { payload: {} }, "orderId"],
  ])("keeps the event and explains %s", (_, changes, message) => {
    const event = createEvent(changes);
    const content = readMessageContent(toValue(event));
    expect(content.event).toEqual(event);
    expect(content.error).toContain(message);
  });

  it.each([
    ["broken JSON", Buffer.from("{broken"), "{broken"],
    ["an empty message", null, ""],
    ["a zero byte that PostgreSQL rejects", Buffer.from("a\0b"), "a\uFFFDb"],
  ])("keeps the raw value of %s", (_, value, rawValue) => {
    const content = readMessageContent(value);
    expect(content).toMatchObject({ event: null, rawValue });
    expect(content.error).toBeTruthy();
  });
});

describe("readEventDetails", () => {
  it("finds the producer and the order", () => {
    expect(readEventDetails(createEvent())).toMatchObject({
      service: "inventory",
      orderId,
    });
  });

  it("shortens a correlation id that is too long for an index", () => {
    const event = createEvent({ correlationId: "x".repeat(5000) });
    expect(readEventDetails(event).correlationId).toHaveLength(200);
  });
});
