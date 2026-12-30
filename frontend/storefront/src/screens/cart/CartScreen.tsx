"use client";

import { useTranslations } from "next-intl";
import { QueryError } from "@/components/QueryError/QueryError";
import { EmptyCart } from "@/features/cart/components/EmptyCart/EmptyCart";
import { canOrder, getCartTotal } from "@/features/cart/model/cart.lines";
import { useCart } from "@/features/cart/model/useCart";
import { Link } from "@/i18n/navigation";
import { CartLine } from "@/screens/cart/components/CartLine/CartLine";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./CartScreen.module.scss";

export function CartScreen() {
  const t = useTranslations();
  const formatPrice = usePriceFormat();
  const { lines, isEmpty, error, isFetching, refetch } = useCart();

  return (
    <main className={styles.page}>
      <h1>{t("cart.title")}</h1>

      {isEmpty && <EmptyCart />}

      {!isEmpty && error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}

      {!isEmpty && !error && !lines && <p>{t("common.loading")}</p>}

      {!isEmpty && lines && (
        <div className={styles.content}>
          <ul className={styles.lines}>
            {lines.map((line) => (
              <CartLine key={line.productId} line={line} />
            ))}
          </ul>
          <aside className={styles.summary}>
            <p className={styles.total}>
              {t("cart.total")}
              <strong>{formatPrice(getCartTotal(lines))}</strong>
            </p>
            {canOrder(lines) ? (
              <Link href="/checkout" className={styles.checkout}>
                {t("cart.checkout")}
              </Link>
            ) : (
              <p className={styles.problem}>{t("cart.fixFirst")}</p>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
