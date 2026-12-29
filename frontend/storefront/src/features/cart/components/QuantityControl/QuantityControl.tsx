"use client";

import { useTranslations } from "next-intl";
import { useCartStore } from "@/features/cart/model/cart.store";
import styles from "./QuantityControl.module.scss";

type QuantityControlProps = {
  productId: string;
  quantity: number;
  available: number;
};

export function QuantityControl({
  productId,
  quantity,
  available,
}: QuantityControlProps) {
  const t = useTranslations("cart");
  const setQuantity = useCartStore((state) => state.setQuantity);

  return (
    <div className={styles.control}>
      <button
        type="button"
        className={styles.button}
        aria-label={t("decrease")}
        disabled={quantity <= 1}
        onClick={() => setQuantity(productId, quantity - 1)}
      >
        −
      </button>
      <output className={styles.quantity}>{quantity}</output>
      <button
        type="button"
        className={styles.button}
        aria-label={t("increase")}
        disabled={quantity >= available}
        onClick={() => setQuantity(productId, quantity + 1)}
      >
        +
      </button>
    </div>
  );
}
