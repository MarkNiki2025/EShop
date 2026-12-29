import { useQuery } from "@tanstack/react-query";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { getCartLines } from "@/features/cart/model/cart.lines";
import { useCartStore } from "@/features/cart/model/cart.store";
import { useCartHydrated } from "@/features/cart/model/useCartHydrated";

export function useCart() {
  const items = useCartStore((state) => state.items);
  const isHydrated = useCartHydrated();
  const {
    data: products,
    error,
    isFetching,
    refetch,
  } = useQuery(productsQueryOptions);

  return {
    lines: isHydrated && products ? getCartLines(items, products) : undefined,
    isEmpty: isHydrated && items.length === 0,
    error,
    isFetching,
    refetch,
  };
}
