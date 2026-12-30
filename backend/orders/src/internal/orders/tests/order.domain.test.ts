import { describe, expect, it } from "vitest";
import { canChangeStatus } from "@/internal/orders/order.domain.js";

describe("canChangeStatus", () => {
  it.each([
    ["created", "reserved"],
    ["created", "cancelled"],
    ["reserved", "payment"],
    ["payment", "confirmed"],
    ["payment", "cancelled"],
  ] as const)("allows %s -> %s", (from, to) => {
    expect(canChangeStatus(from, to)).toBe(true);
  });

  it.each([
    ["created", "confirmed"],
    ["reserved", "confirmed"],
    ["confirmed", "cancelled"],
    ["cancelled", "confirmed"],
    ["payment", "payment"],
  ] as const)("forbids %s -> %s", (from, to) => {
    expect(canChangeStatus(from, to)).toBe(false);
  });
});
