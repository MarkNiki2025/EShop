import { describe, expect, it } from "vitest";
import {
  chooseActionAfterCancellation,
  chooseActionAfterMoney,
} from "@/api/payments/payment.domain.js";

describe("chooseActionAfterMoney", () => {
  it.each([
    ["pending", "confirm"],
    ["failed", "refund"],
    ["cancelled", "refund"],
    ["succeeded", "ignore"],
    ["refunded", "ignore"],
  ] as const)("%s payment -> %s", (status, action) => {
    expect(chooseActionAfterMoney(status)).toBe(action);
  });
});

describe("chooseActionAfterCancellation", () => {
  it.each([
    ["pending", "close"],
    ["failed", "close"],
    ["succeeded", "refund"],
    ["cancelled", "ignore"],
    ["refunded", "ignore"],
  ] as const)("%s payment -> %s", (status, action) => {
    expect(chooseActionAfterCancellation(status)).toBe(action);
  });
});
