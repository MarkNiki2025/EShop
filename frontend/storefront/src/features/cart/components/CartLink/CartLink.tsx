"use client";

import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCartStore } from "@/features/cart/model/cart.store";
import { Link } from "@/i18n/navigation";
import styles from "./CartLink.module.scss";

export function CartLink() {
  const t = useTranslations("cart");
  const count = useCartStore(({ items }) =>
    items.reduce((sum, { quantity }) => sum + quantity, 0),
  );

  return (
    <Link href="/cart" className={styles.link}>
      <ShoppingCart size={20} />
      <span className={styles.title}>{t("title")}</span>
      {count > 0 && <span className={styles.count}>{count}</span>}
    </Link>
  );
}
