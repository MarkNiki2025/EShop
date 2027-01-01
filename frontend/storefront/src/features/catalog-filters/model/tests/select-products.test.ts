import type { Product } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import {
  type CatalogFilterValues,
  selectProducts,
} from "@/features/catalog-filters/model/select-products";

const createProduct = (changes: Partial<Product>): Product => ({
  id: crypto.randomUUID(),
  name: "Product",
  imageUrl: null,
  price: 10_000,
  available: 5,
  category: "other",
  createdAt: "2026-12-30T12:00:00.000Z",
  ...changes,
});

const products = [
  createProduct({
    name: "Wireless mouse",
    price: 129_900,
    category: "peripherals",
  }),
  createProduct({
    name: "Wireless headphones",
    price: 459_900,
    category: "audio",
    createdAt: "2026-12-31T12:00:00.000Z",
  }),
  createProduct({
    name: "Laptop stand",
    price: 74_900,
    available: 0,
    category: "home",
  }),
];

const noFilters: CatalogFilterValues = {
  search: "",
  category: null,
  priceFrom: null,
  priceTo: null,
  inStockOnly: false,
  sort: "newest",
};

const selectNames = (filters: Partial<CatalogFilterValues>): string[] =>
  selectProducts(products, {
    filters: { ...noFilters, ...filters },
    getCategoryName: (category) => (category === "audio" ? "Аудіо" : category),
  }).map(({ name }) => name);

describe("selectProducts", () => {
  it("shows the newest first and the same age by name", () => {
    expect(selectNames({})).toEqual([
      "Wireless headphones",
      "Laptop stand",
      "Wireless mouse",
    ]);
  });

  it.each<[string, Partial<CatalogFilterValues>, string[]]>([
    [
      "every word in any order and case",
      { search: " MOUSE  wire " },
      ["Wireless mouse"],
    ],
    ["the translated category", { search: "аудіо" }, ["Wireless headphones"]],
    ["a category", { category: "home" }, ["Laptop stand"]],
    [
      "a price range with its borders",
      { priceFrom: 749, priceTo: 1299 },
      ["Laptop stand", "Wireless mouse"],
    ],
    [
      "only products in stock",
      { inStockOnly: true },
      ["Wireless headphones", "Wireless mouse"],
    ],
    [
      "nothing when the filters do not overlap",
      { search: "mouse", category: "audio" },
      [],
    ],
  ])("finds by %s", (_, filters, names) => {
    expect(selectNames(filters)).toEqual(names);
  });

  it("sorts by price in both directions", () => {
    const cheapFirst = selectNames({ sort: "priceAsc" });
    expect(cheapFirst).toEqual([
      "Laptop stand",
      "Wireless mouse",
      "Wireless headphones",
    ]);
    expect(selectNames({ sort: "priceDesc" })).toEqual(cheapFirst.toReversed());
  });
});
