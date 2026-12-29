"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button/Button";
import { productsQueryOptions } from "@/entities/product/product.queries";
import { getCartLines, getCartTotal } from "@/features/cart/model/cart.lines";
import { useCartStore } from "@/features/cart/model/cart.store";
import { useCartHydrated } from "@/features/cart/model/useCartHydrated";
import { Link } from "@/i18n/navigation";
import { CartLine } from "@/screens/cart/components/CartLine/CartLine";
import { getErrorCode } from "@/shared/api/error-code";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./CartScreen.module.scss";

export function CartScreen() {
  const t = useTranslations();
  const formatPrice = usePriceFormat();
  const items = useCartStore((state) => state.items);
  const isHydrated = useCartHydrated();
  const {
    data: products,
    error,
    isFetching,
    refetch,
  } = useQuery(productsQueryOptions);

  const isEmpty = isHydrated && items.length === 0;
  const lines = products && getCartLines(items, products);

  return (
    <main className={styles.page}>
      <h1>{t("cart.title")}</h1>

      {isEmpty && (
        <p>
          {t("cart.empty")} <Link href="/">{t("cart.toCatalog")}</Link>
        </p>
      )}

      {!isEmpty && error && (
        <div role="alert">
          <p>{t(`errors.${getErrorCode(error)}`)}</p>
          <Button disabled={isFetching} onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        </div>
      )}

      {!isEmpty && !error && !(isHydrated && lines) && (
        <p>{t("common.loading")}</p>
      )}

      {isHydrated && lines && lines.length > 0 && (
        <>
          <ul className={styles.lines}>
            {lines.map((line) => (
              <CartLine key={line.productId} line={line} />
            ))}
          </ul>
          <p className={styles.total}>
            {t("cart.total", { total: formatPrice(getCartTotal(lines)) })}
          </p>
        </>
      )}
    </main>
  );
}
