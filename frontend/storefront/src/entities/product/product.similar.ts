import type { Product } from "@eshop/shared/contracts";

const SIMILAR_LIMIT = 4;

export function findSimilarProducts(
  products: Product[],
  { id, category }: Product,
): Product[] {
  const similar = products.filter(
    (product) => product.category === category && product.id !== id,
  );
  return [
    ...similar.filter(({ available }) => available > 0),
    ...similar.filter(({ available }) => available === 0),
  ].slice(0, SIMILAR_LIMIT);
}
