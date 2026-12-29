"use client";

import type { Order } from "@eshop/shared/contracts";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button/Button";
import { useCartStore } from "@/features/cart/model/cart.store";
import { useRouter } from "@/i18n/navigation";

export function OrderAgainButton({ items }: { items: Order["items"] }) {
  const t = useTranslations("order");
  const router = useRouter();
  const add = useCartStore((state) => state.add);

  const orderAgain = () => {
    for (const { productId, quantity } of items) {
      add(productId, quantity);
    }
    router.push("/cart");
  };

  return <Button onClick={orderAgain}>{t("again")}</Button>;
}
