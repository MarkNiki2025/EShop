import type { Product } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import { findSimilarProducts } from "@/entities/product/product.similar";

const createProduct = (
  id: string,
  changes: Partial<Product> = {},
): Product => ({
  id,
  name: id,
  imageUrl: null,
  price: 10_000,
  available: 5,
  category: "audio",
  createdAt: "2026-12-30T12:00:00.000Z",
  ...changes,
});

const findIds = (products: Product[]): string[] =>
  findSimilarProducts(products, createProduct("current")).map(({ id }) => id);

describe("findSimilarProducts", () => {
  it("takes other products of the same category", () => {
    expect(
      findIds([
        createProduct("current"),
        createProduct("headphones"),
        createProduct("mouse", { category: "peripherals" }),
      ]),
    ).toEqual(["headphones"]);
  });

  it("puts sold out products last and takes four at most", () => {
    expect(
      findIds([
        createProduct("sold-out", { available: 0 }),
        createProduct("first"),
        createProduct("second"),
        createProduct("third"),
      ]),
    ).toEqual(["first", "second", "third", "sold-out"]);
    expect(
      findIds(["a", "b", "c", "d", "e"].map((id) => createProduct(id))),
    ).toHaveLength(4);
  });
});
