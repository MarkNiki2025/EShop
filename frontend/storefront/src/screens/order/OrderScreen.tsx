"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { QueryError } from "@/components/QueryError/QueryError";
import { orderQueryOptions } from "@/entities/order/order.queries";
import { OrderAgainButton } from "@/features/order-again/OrderAgainButton";
import { OrderStages } from "@/screens/order/components/OrderStages/OrderStages";
import { PayLink } from "@/screens/order/components/PayLink/PayLink";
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
        <div className={styles.content}>
          <div className={styles.status}>
            {order.status === "cancelled" ? (
              <div className={styles.cancelled}>
                <p>
                  <strong>{t("order.status.cancelled")}.</strong>{" "}
                  {order.cancelReason &&
                    t(`order.reason.${order.cancelReason}`)}
                </p>
                {order.isStockReturned && <p>{t("order.stockReturned")}</p>}
                {order.isRefunded && <p>{t("order.refunded")}</p>}
                <OrderAgainButton items={order.items} />
              </div>
            ) : (
              <>
                <OrderStages status={order.status} />
                {order.status === "payment" && order.paymentUrl && (
                  <PayLink url={order.paymentUrl} />
                )}
              </>
            )}
          </div>
          <div className={styles.summary}>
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
              {t("cart.total")}
              <strong>{formatPrice(order.total)}</strong>
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
