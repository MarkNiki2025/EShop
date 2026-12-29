import { describe, expect, it } from "vitest";
import {
  createOrderRequestSchema,
  orderSchema,
  orderStatusUpdateSchema,
} from "@/contracts/order.js";

const orderId = "3f0c1a52-8f4e-4b7a-9c55-0d4a5b1f7e21";
const productId = "b7a1f0de-2c3b-4c1e-8a57-6f1d2e3c4b5a";

const confirmedOrder = {
  id: orderId,
  createdAt: "2026-12-29T09:00:00.000Z",
  items: [{ productId, name: "Keyboard", price: 19999, quantity: 2 }],
  total: 39998,
  status: "confirmed",
  cancelReason: null,
};

describe("orderSchema", () => {
  it("accepts a confirmed order", () => {
    expect(orderSchema.parse(confirmedOrder)).toEqual(confirmedOrder);
  });

  it("rejects a price in hryvnias with a fraction", () => {
    const order = { ...confirmedOrder, total: 399.98 };

    expect(orderSchema.safeParse(order).success).toBe(false);
  });
});

describe("orderStatusUpdateSchema", () => {
  it.each([
    { status: "cancelled", cancelReason: "OUT_OF_STOCK", valid: true },
    { status: "cancelled", cancelReason: null, valid: false },
    { status: "payment", cancelReason: null, valid: true },
    { status: "payment", cancelReason: "PAYMENT_FAILED", valid: false },
  ])(
    "$status with reason $cancelReason is valid: $valid",
    ({ status, cancelReason, valid }) => {
      const update = { orderId, status, cancelReason };

      expect(orderStatusUpdateSchema.safeParse(update).success).toBe(valid);
    },
  );
});

const customer = {
  name: "Olena",
  email: "olena@example.com",
  phone: "+380501234567",
  address: "Kyiv, 1 Example St",
};

describe("createOrderRequestSchema", () => {
  it("accepts a phone with spaces and brackets and removes them", () => {
    const request = createOrderRequestSchema.parse({
      items: [{ productId, quantity: 1 }],
      customer: { ...customer, phone: "+380 (50) 123-45-67" },
    });

    expect(request.customer.phone).toBe("+380501234567");
  });

  it.each([
    { name: "no items", items: [] },
    { name: "zero quantity", items: [{ productId, quantity: 0 }] },
    { name: "fractional quantity", items: [{ productId, quantity: 1.5 }] },
  ])("rejects $name", ({ items }) => {
    const request = { items, customer };

    expect(createOrderRequestSchema.safeParse(request).success).toBe(false);
  });
});
