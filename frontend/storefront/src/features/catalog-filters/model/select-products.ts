import type { Product, ProductCategory } from "@eshop/shared/contracts";

const KOPIYKAS_IN_HRYVNIA = 100;

export const PRODUCT_SORTS = [
  "newest",
  "priceAsc",
  "priceDesc",
  "name",
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number];

export type CatalogFilterValues = {
  search: string;
  category: ProductCategory | null;
  priceFrom: number | null;
  priceTo: number | null;
  inStockOnly: boolean;
  sort: ProductSort;
};

type SelectOptions = {
  filters: CatalogFilterValues;
  getCategoryName: (category: ProductCategory) => string;
};

type Comparison = (first: Product, second: Product) => number;

const compareNames: Comparison = (first, second) =>
  first.name.localeCompare(second.name);

const comparisons: Record<ProductSort, Comparison> = {
  newest: (first, second) => second.createdAt.localeCompare(first.createdAt),
  priceAsc: (first, second) => first.price - second.price,
  priceDesc: (first, second) => second.price - first.price,
  name: compareNames,
};

export function selectProducts(
  products: Product[],
  { filters, getCategoryName }: SelectOptions,
): Product[] {
  const words = filters.search.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const compare = comparisons[filters.sort];

  return products
    .filter((product) => {
      const text =
        `${product.name} ${getCategoryName(product.category)}`.toLocaleLowerCase();
      return (
        words.every((word) => text.includes(word)) &&
        (!filters.category || product.category === filters.category) &&
        isInPriceRange(product.price, filters) &&
        (!filters.inStockOnly || product.available > 0)
      );
    })
    .toSorted(
      (first, second) => compare(first, second) || compareNames(first, second),
    );
}

export function findUsedCategories(products: Product[]): ProductCategory[] {
  return [...new Set(products.map(({ category }) => category))];
}

function isInPriceRange(
  price: number,
  { priceFrom, priceTo }: CatalogFilterValues,
): boolean {
  return (
    (priceFrom === null || price >= priceFrom * KOPIYKAS_IN_HRYVNIA) &&
    (priceTo === null || price <= priceTo * KOPIYKAS_IN_HRYVNIA)
  );
}
