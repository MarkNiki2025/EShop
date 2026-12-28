import { describe, expect, it } from "vitest";
import { z } from "zod";
import { findPayloadSchema } from "../registry.js";

const orderCreatedV1 = z.object({ orderId: z.string() });
const schemas = { OrderCreated: { 1: orderCreatedV1 } };

describe("findPayloadSchema", () => {
  it("returns the schema registered for the type and version", () => {
    expect(findPayloadSchema(schemas, "OrderCreated", 1)).toEqual({
      ok: true,
      schema: orderCreatedV1,
    });
  });

  it("reports an unknown version of a known type", () => {
    expect(findPayloadSchema(schemas, "OrderCreated", 2)).toEqual({
      ok: false,
      reason: "unknown_version",
      message: 'Unknown version 2 of event type "OrderCreated"',
    });
  });

  // "constructor" exists on every JS object, so a plain lookup would find it.
  it.each(["OrderExploded", "constructor"])(
    "reports unknown type %s",
    (type) => {
      expect(findPayloadSchema(schemas, type, 1)).toEqual({
        ok: false,
        reason: "unknown_type",
        message: `Unknown event type "${type}"`,
      });
    },
  );
});
