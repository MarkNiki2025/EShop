"use client";

import { Button } from "@eshop/shared/frontend";
import { useInfiniteQuery } from "@tanstack/react-query";
import { QueryError } from "@/components/QueryError/QueryError";
import { ordersQueryOptions } from "@/entities/order/order.queries";
import { OrdersTable } from "@/screens/orders/OrdersTable";
import styles from "./OrdersScreen.module.scss";

export function OrdersScreen() {
  const {
    data,
    error,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery(ordersQueryOptions);
  const orders = data?.pages.flatMap((page) => page.orders) ?? [];

  return (
    <>
      <div className={styles.heading}>
        <h1>Замовлення</h1>
        <Button variant="soft" disabled={isFetching} onClick={() => refetch()}>
          Оновити
        </Button>
      </div>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!data && !error && <p>Завантаження…</p>}
      {data && orders.length === 0 && <p>Замовлень ще немає.</p>}
      {orders.length > 0 && <OrdersTable orders={orders} />}
      {hasNextPage && (
        <Button
          variant="soft"
          disabled={isFetching}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage ? "Завантажуємо…" : "Показати старіші"}
        </Button>
      )}
    </>
  );
}
