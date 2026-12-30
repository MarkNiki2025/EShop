import { describe, expect, it } from "vitest";
import { mergeAndSortItems } from "@/internal/stock/stock.domain.js";

describe("mergeAndSortItems", () => {
  it("gives the same product order for every order of the request", () => {
    const first = { productId: "a", quantity: 1 };
    const second = { productId: "b", quantity: 2 };
    expect(mergeAndSortItems([second, first])).toEqual([first, second]);
    expect(mergeAndSortItems([first, second])).toEqual([first, second]);
  });

  it("adds up a product requested twice", () => {
    const items = [
      { productId: "a", quantity: 1 },
      { productId: "a", quantity: 2 },
    ];
    expect(mergeAndSortItems(items)).toEqual([{ productId: "a", quantity: 3 }]);
  });
});
