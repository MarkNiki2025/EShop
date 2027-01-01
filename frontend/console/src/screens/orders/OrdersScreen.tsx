"use client";

import { Button } from "@eshop/shared/frontend";
import { useInfiniteQuery } from "@tanstack/react-query";
import { LiveStatus } from "@/components/LiveStatus/LiveStatus";
import { QueryError } from "@/components/QueryError/QueryError";
import { ordersQueryOptions } from "@/entities/order/order.queries";
import { useLiveRefresh } from "@/features/live-query/useLiveRefresh";
import { OrdersTable } from "@/screens/orders/OrdersTable";
import styles from "./OrdersScreen.module.scss";

const LIVE_ORDERS = {
  path: "/ops/orders/stream",
  queryKey: ordersQueryOptions.queryKey,
};

export function OrdersScreen() {
  const { isLost } = useLiveRefresh(LIVE_ORDERS);
  const {
    data,
    dataUpdatedAt,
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
        {data && <LiveStatus isLost={isLost} updatedAt={dataUpdatedAt} />}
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
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage ? "Завантажуємо…" : "Показати старіші"}
        </Button>
      )}
    </>
  );
}
