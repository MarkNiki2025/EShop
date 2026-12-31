import { describe, expect, it } from "vitest";
import {
  calculateExpiry,
  canChangeStatus,
} from "@/internal/orders/order.domain.js";

describe("canChangeStatus", () => {
  it.each([
    ["created", "reserved"],
    ["created", "cancelled"],
    ["reserved", "payment"],
    ["reserved", "cancelled"],
    ["reserved", "confirmed"],
    ["payment", "confirmed"],
    ["payment", "cancelled"],
  ] as const)("allows %s -> %s", (from, to) => {
    expect(canChangeStatus(from, to)).toBe(true);
  });

  it.each([
    ["created", "confirmed"],
    ["confirmed", "cancelled"],
    ["cancelled", "confirmed"],
    ["cancelled", "cancelled"],
    ["cancelled", "payment"],
    ["payment", "payment"],
  ] as const)("forbids %s -> %s", (from, to) => {
    expect(canChangeStatus(from, to)).toBe(false);
  });
});

describe("calculateExpiry", () => {
  it("gives the customer two minutes to pay", () => {
    const reservedAt = new Date("2026-12-30T10:00:00Z");
    expect(calculateExpiry(reservedAt)).toEqual(
      new Date("2026-12-30T10:02:00Z"),
    );
  });
});
