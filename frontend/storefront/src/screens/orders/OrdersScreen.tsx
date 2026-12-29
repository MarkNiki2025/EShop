"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { QueryError } from "@/components/QueryError/QueryError";
import { ordersQueryOptions } from "@/entities/order/order.queries";
import { Link } from "@/i18n/navigation";
import { OrderCard } from "@/screens/orders/components/OrderCard/OrderCard";
import styles from "./OrdersScreen.module.scss";

export function OrdersScreen() {
  const t = useTranslations();
  const {
    data: orders,
    error,
    isFetching,
    refetch,
  } = useQuery(ordersQueryOptions);

  return (
    <main className={styles.page}>
      <h1>{t("order.listTitle")}</h1>

      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!orders && !error && <p>{t("common.loading")}</p>}
      {orders?.length === 0 && (
        <p>
          {t("order.listEmpty")} <Link href="/">{t("cart.toCatalog")}</Link>
        </p>
      )}

      <ul className={styles.list}>
        {orders?.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </ul>
    </main>
  );
}
