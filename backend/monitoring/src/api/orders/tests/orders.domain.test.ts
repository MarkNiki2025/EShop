import type { EventType, KafkaMessage } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import { summarizeOrder } from "@/api/orders/orders.domain.js";

const orderId = "0b0f3c5e-7c43-4d6e-9d0b-3a4b7f1c2d10";

const createMessage = (
  type: EventType,
  changes: Partial<KafkaMessage> = {},
  payload: Record<string, unknown> = {},
): KafkaMessage => ({
  position: 1,
  topic: "orders.events",
  partition: 0,
  offset: "0",
  key: orderId,
  event: {
    id: "5a1d3f0e-52f3-4c55-8f0e-0c5a4a1f7b11",
    type,
    version: 1,
    occurredAt: "2026-01-01T00:00:00.000Z",
    correlationId: "correlation",
    causationId: null,
    payload: { orderId, ...payload },
  } as KafkaMessage["event"],
  rawValue: null,
  receivedAt: "2026-01-01T00:00:01.000Z",
  service: "orders",
  isDuplicate: false,
  error: null,
  ...changes,
});

describe("summarizeOrder", () => {
  it("does not depend on the order in which topics were read", () => {
    const summary = summarizeOrder(orderId, [
      createMessage("OrderConfirmed", { position: 1 }),
      createMessage("StockReserved", { position: 2 }),
      createMessage("CreateOrder", { position: 3 }),
    ]);

    expect(summary.status).toBe("confirmed");
    expect(summary.position).toBe(3);
  });

  it("reads the total and the cancel reason", () => {
    const summary = summarizeOrder(orderId, [
      createMessage("CreateOrder"),
      createMessage("OrderCreated", {}, { total: 5000 }),
      createMessage("OrderCancelled", {}, { reason: "PAYMENT_TIMEOUT" }),
    ]);

    expect(summary).toMatchObject({
      status: "cancelled",
      cancelReason: "PAYMENT_TIMEOUT",
      total: 5000,
    });
  });

  it("counts a broken message but does not change the status by it", () => {
    const summary = summarizeOrder(orderId, [
      createMessage("CreateOrder"),
      createMessage("CreateOrder", { isDuplicate: true }),
      createMessage("OrderConfirmed", { error: "Invalid payload" }),
    ]);

    expect(summary).toMatchObject({
      status: "created",
      duplicateCount: 1,
      errorCount: 1,
    });
  });
});
