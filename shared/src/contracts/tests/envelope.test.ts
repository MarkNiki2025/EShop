import { describe, expect, it } from "vitest";
import { eventEnvelopeSchema } from "@/contracts/envelope.js";

const validEnvelope = {
  id: "3f0c1a52-8f4e-4b7a-9c55-0d4a5b1f7e21",
  type: "OrderCreated",
  version: 1,
  occurredAt: "2026-12-28T15:00:00.000Z",
  correlationId: "b7a1f0de-2c3b-4c1e-8a57-6f1d2e3c4b5a",
  causationId: null,
  payload: { orderId: "order-1" },
};

describe("eventEnvelopeSchema", () => {
  it("accepts a valid envelope without changing it", () => {
    expect(eventEnvelopeSchema.parse(validEnvelope)).toEqual(validEnvelope);
  });

  it.each(Object.keys(validEnvelope))(
    "rejects an envelope without %s",
    (field) => {
      const envelope: Record<string, unknown> = { ...validEnvelope };
      delete envelope[field];

      const result = eventEnvelopeSchema.safeParse(envelope);

      expect(result.error?.issues.map((issue) => issue.path)).toEqual([
        [field],
      ]);
    },
  );

  it("rejects occurredAt that is not in UTC", () => {
    const envelope = {
      ...validEnvelope,
      occurredAt: "2026-12-28T17:00:00+02:00",
    };

    expect(eventEnvelopeSchema.safeParse(envelope).success).toBe(false);
  });
});
