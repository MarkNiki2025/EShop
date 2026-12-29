"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { QueryError } from "@/components/QueryError/QueryError";
import { orderQueryOptions } from "@/entities/order/order.queries";
import { OrderAgainButton } from "@/features/order-again/OrderAgainButton";
import { OrderStages } from "@/screens/order/components/OrderStages/OrderStages";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./OrderScreen.module.scss";

export function OrderScreen({ orderId }: { orderId: string }) {
  const t = useTranslations();
  const formatPrice = usePriceFormat();
  const {
    data: order,
    error,
    isFetching,
    refetch,
  } = useQuery(orderQueryOptions(orderId));

  return (
    <main className={styles.page}>
      <h1>{t("order.title")}</h1>
      <p className={styles.number}>{t("order.number", { orderId })}</p>

      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!order && !error && <p>{t("common.loading")}</p>}

      {order && (
        <>
          {order.status === "cancelled" ? (
            <div className={styles.cancelled}>
              <p>
                <strong>{t("order.status.cancelled")}.</strong>{" "}
                {order.cancelReason && t(`order.reason.${order.cancelReason}`)}
              </p>
              <OrderAgainButton items={order.items} />
            </div>
          ) : (
            <OrderStages status={order.status} />
          )}

          <ul className={styles.items}>
            {order.items.map(({ productId, name, price, quantity }) => (
              <li key={productId} className={styles.item}>
                <span>
                  {name} × {quantity}
                </span>
                <span>{formatPrice(price * quantity)}</span>
              </li>
            ))}
          </ul>
          <p className={styles.total}>
            {t("cart.total", { total: formatPrice(order.total) })}
          </p>
        </>
      )}
    </main>
  );
}
