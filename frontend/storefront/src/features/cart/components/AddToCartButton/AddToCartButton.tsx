"use client";

import type { Product } from "@eshop/shared/contracts";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button/Button";
import { useCartStore } from "@/features/cart/model/cart.store";

export function AddToCartButton({ product }: { product: Product }) {
  const t = useTranslations("cart");
  const add = useCartStore((state) => state.add);
  const quantity = useCartStore(
    ({ items }) =>
      items.find(({ productId }) => productId === product.id)?.quantity ?? 0,
  );

  return (
    <Button
      disabled={quantity >= product.available}
      onClick={() => add(product.id)}
    >
      {quantity > 0 ? t("inCart", { count: quantity }) : t("add")}
    </Button>
  );
}
