import type { KafkaMessage } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import {
  buildOrderLogsQuery,
  listEventHandlings,
  parseOrderLogRecord,
  toLogLine,
} from "@/api/orders/order-logs.domain.js";

const orderId = "0b0f3c5e-7c43-4d6e-9d0b-3a4b7f1c2d10";
const eventId = "5a1d3f0e-52f3-4c55-8f0e-0c5a4a1f7b11";
const DAY_MS = 24 * 60 * 60_000;

const createMessage = (
  correlationId: string,
  receivedAt: string,
): KafkaMessage =>
  ({ event: { correlationId }, receivedAt }) as unknown as KafkaMessage;

const parseRecord = (fields: Record<string, unknown>) => {
  const record = parseOrderLogRecord(
    JSON.stringify({
      level: 30,
      time: Date.parse("2026-01-01T00:00:00.000Z"),
      service: "inventory",
      msg: "Event processed",
      ...fields,
    }),
  );
  if (!record) throw new Error("The record is not readable");
  return record;
};

describe("buildOrderLogsQuery", () => {
  it("searches every correlationId of the order and the order itself", () => {
    const { query } = buildOrderLogsQuery({
      orderId,
      messages: [
        createMessage("trace.1", "2026-01-01T00:02:00.000Z"),
        createMessage("trace-2", "2026-01-01T00:01:00.000Z"),
        createMessage("trace.1", "2026-01-01T00:03:00.000Z"),
      ],
      now: Date.parse("2026-01-02T00:00:00.000Z"),
    });

    expect(query).toContain(String.raw`correlationId=~"trace\\.1|trace-2"`);
    expect(query).toContain(`orderId="${orderId}"`);
  });

  it("starts before the earliest message and never asks for over 30 days", () => {
    const { startMs, endMs } = buildOrderLogsQuery({
      orderId,
      messages: [
        createMessage("trace-1", "2026-01-01T00:02:00.000Z"),
        createMessage("trace-1", "2026-01-01T00:01:00.000Z"),
      ],
      now: Date.parse("2026-06-01T00:00:00.000Z"),
    });

    expect(new Date(startMs).toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(endMs - startMs).toBe(30 * DAY_MS);
  });
});

describe("order log records", () => {
  it("skips lines it cannot read", () => {
    expect(parseOrderLogRecord("not json")).toBeNull();
    expect(parseOrderLogRecord('{"level":30}')).toBeNull();
  });

  it("shows the request, the event type and the error in the message", () => {
    const request = parseRecord({
      msg: "request completed",
      req: { method: "POST", url: "/orders" },
      res: { statusCode: 201 },
    });
    const failure = parseRecord({
      level: 50,
      msg: "Message will be tried again",
      eventType: "StockReserved",
      err: { message: "timeout" },
    });

    expect(toLogLine(request).message).toBe(
      "request completed: POST /orders 201",
    );
    expect(toLogLine(failure)).toMatchObject({
      level: "error",
      message: "Message will be tried again: StockReserved: timeout",
    });
  });

  it("takes handlings only from lines about the result of an event", () => {
    const handlings = listEventHandlings([
      parseRecord({ msg: "request completed" }),
      parseRecord({ eventId, msg: "Status change skipped" }),
      parseRecord({
        eventId,
        outcome: "retry",
        attempt: 1,
        err: { message: "timeout" },
      }),
      parseRecord({ eventId, outcome: "processed", attempt: 2 }),
    ]);

    expect(
      handlings.map(({ outcome, attempt, error }) => [outcome, attempt, error]),
    ).toEqual([
      ["retry", 1, "timeout"],
      ["processed", 2, null],
    ]);
  });
});
