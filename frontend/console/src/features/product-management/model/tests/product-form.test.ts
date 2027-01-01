import { PRODUCT_PHOTO_MAX_BYTES } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import {
  type ProductFormValues,
  productFormSchema,
  toCreateProductRequest,
} from "@/features/product-management/model/product-form";

const values: ProductFormValues = {
  name: "Keyboard",
  category: "peripherals",
  stock: 5,
  priceInHryvnias: 1299.99,
  imageUrl: "",
  photo: null,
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

describe("productFormSchema", () => {
  const isAccepted = (type: string, size = 1): boolean =>
    productFormSchema.safeParse({
      ...values,
      photo: new File([new Uint8Array(size)], "photo", { type }),
    }).success;

  it.each([
    ["image/jpeg", true],
    ["image/png", true],
    ["image/webp", true],
    ["image/svg+xml", false],
    ["application/pdf", false],
  ])("checks the type %s", (type, expected) => {
    expect(isAccepted(type)).toBe(expected);
  });

  it("refuses a photo over the limit", () => {
    expect(isAccepted("image/jpeg", PRODUCT_PHOTO_MAX_BYTES)).toBe(true);
    expect(isAccepted("image/jpeg", PRODUCT_PHOTO_MAX_BYTES + 1)).toBe(false);
  });
});
