"use client";

import type { Customer } from "@eshop/shared/contracts";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { QueryError } from "@/components/QueryError/QueryError";
import { profileQueryOptions } from "@/entities/profile/profile.queries";
import { EmptyCart } from "@/features/cart/components/EmptyCart/EmptyCart";
import {
  type CartLineData,
  canOrder,
  getCartTotal,
} from "@/features/cart/model/cart.lines";
import { useCart } from "@/features/cart/model/useCart";
import { CheckoutForm } from "@/features/checkout/components/CheckoutForm/CheckoutForm";
import { useCreateOrder } from "@/features/checkout/model/useCreateOrder";
import { Link } from "@/i18n/navigation";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./CheckoutScreen.module.scss";

export function CheckoutScreen() {
  const t = useTranslations();
  const formatPrice = usePriceFormat();
  const { lines, isEmpty, error, isFetching, refetch } = useCart();
  const profile = useQuery(profileQueryOptions);
  const order = useCreateOrder();

  const submit = async (cartLines: CartLineData[], customer: Customer) => {
    const items = cartLines.map(({ productId, quantity }) => ({
      productId,
      quantity,
    }));
    await order.mutateAsync({ items, customer }).catch(() => undefined);
  };

  const renderContent = () => {
    if (order.isSuccess) {
      return <p>{t("common.loading")}</p>;
    }
    if (isEmpty) {
      return <EmptyCart />;
    }
    if (!lines && error) {
      return (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      );
    }
    if (!lines || profile.isPending) {
      return <p>{t("common.loading")}</p>;
    }
    if (!canOrder(lines) && !order.isPending && !order.isError) {
      return (
        <p>
          {t("cart.fixFirst")} <Link href="/cart">{t("cart.title")}</Link>
        </p>
      );
    }
    return (
      <div className={styles.content}>
        <div className={styles.form}>
          <CheckoutForm
            profile={profile.data ?? undefined}
            error={order.error}
            onSubmit={(customer) => submit(lines, customer)}
          />
        </div>
        <aside className={styles.summary}>
          <ul className={styles.items}>
            {lines.map(({ productId, product, quantity }) => (
              <li key={productId}>
                {product?.name} × {quantity}
              </li>
            ))}
          </ul>
          <p className={styles.total}>
            {t("cart.total")}
            <strong>{formatPrice(getCartTotal(lines))}</strong>
          </p>
        </aside>
      </div>
    );
  };

  return (
    <main className={styles.page}>
      <h1>{t("checkout.title")}</h1>
      {renderContent()}
    </main>
  );
}
