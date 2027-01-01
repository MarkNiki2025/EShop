import { describe, expect, it } from "vitest";
import {
  type ProductFormValues,
  toCreateProductRequest,
} from "@/features/product-management/model/product-form";

const values: ProductFormValues = {
  name: "Keyboard",
  category: "peripherals",
  stock: 5,
  priceInHryvnias: 1299.99,
  imageUrl: "",
};

describe("toCreateProductRequest", () => {
  it.each([
    [1299.99, 129_999],
    [0.29, 29],
    [1.15, 115],
  ])("turns %d hryvnias into %d kopiykas", (priceInHryvnias, price) => {
    expect(toCreateProductRequest({ ...values, priceInHryvnias }).price).toBe(
      price,
    );
  });

  it("sends no picture as null", () => {
    expect(toCreateProductRequest(values).imageUrl).toBeNull();
  });
});
