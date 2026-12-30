import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createEvent } from "@/kafka/event/create-event.js";
import { runWithEvent } from "@/kafka/event/event-context.js";
import { parseEvent } from "@/kafka/event/parse-event.js";

const createReserved = () =>
  createEvent(
    "StockReserved",
    { orderId: randomUUID() },
    { correlationId: "request-1" },
  );

describe("parseEvent", () => {
  it("returns a valid event unchanged", () => {
    const event = createReserved();
    expect(parseEvent(JSON.parse(JSON.stringify(event)))).toEqual(event);
  });

  it("rejects an unknown version", () => {
    expect(() => parseEvent({ ...createReserved(), version: 2 })).toThrow(
      'Unknown version 2 of event type "StockReserved"',
    );
  });

  it("rejects a payload that does not match the schema", () => {
    expect(() => parseEvent({ ...createReserved(), payload: {} })).toThrow();
  });
});

describe("createEvent", () => {
  it("links the new event to the one being processed", async () => {
    const cause = createReserved();
    const orderId = cause.payload.orderId;
    const next = await runWithEvent(cause, async () =>
      createEvent("OrderConfirmed", { orderId }),
    );
    expect(next.correlationId).toBe("request-1");
    expect(next.causationId).toBe(cause.id);
  });

  it("refuses to lose the correlationId", () => {
    expect(() =>
      createEvent("OrderConfirmed", { orderId: randomUUID() }),
    ).toThrow("needs a correlationId");
  });
});
