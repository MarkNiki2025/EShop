import type { Product } from "@eshop/shared/contracts";
import type { CartItem } from "@/features/cart/model/cart.store";

export type CartLineData = CartItem & { product: Product | undefined };

export function getCartLines(
  items: CartItem[],
  products: Product[],
): CartLineData[] {
  return items.map((item) => ({
    ...item,
    product: products.find((product) => product.id === item.productId),
  }));
}

export function getCartTotal(lines: CartLineData[]) {
  return lines.reduce(
    (total, { product, quantity }) => total + (product?.price ?? 0) * quantity,
    0,
  );
}

export function canOrder(lines: CartLineData[]) {
  return lines.every(
    ({ product, quantity }) => product && quantity <= product.available,
  );
}
