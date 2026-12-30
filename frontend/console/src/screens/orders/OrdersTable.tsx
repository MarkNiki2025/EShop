import type { OrderSummary } from "@eshop/shared/contracts";
import Link from "next/link";
import { CopyButton } from "@/components/CopyButton/CopyButton";
import { OrderStatus } from "@/entities/order/components/OrderStatus/OrderStatus";
import { formatPrice } from "@/shared/lib/format-price";
import { formatTime } from "@/shared/lib/format-time";
import { shortenId } from "@/shared/lib/shorten-id";
import styles from "./OrdersScreen.module.scss";

export function OrdersTable({ orders }: { orders: OrderSummary[] }) {
  return (
    <div className={styles.viewport}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Замовлення</th>
            <th scope="col">Створено</th>
            <th scope="col">Статус</th>
            <th scope="col" className={styles.number}>
              Сума
            </th>
            <th scope="col">Проблеми</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <Link href={`/orders/${order.id}`} title={order.id}>
                  {shortenId(order.id)}
                </Link>{" "}
                <CopyButton text={order.id} />
              </td>
              <td>{formatTime(order.createdAt)}</td>
              <td>
                <OrderStatus
                  status={order.status}
                  cancelReason={order.cancelReason}
                />
              </td>
              <td className={styles.number}>
                {order.total === null ? "невідома" : formatPrice(order.total)}
              </td>
              <td className={order.errorCount > 0 ? styles.problem : undefined}>
                {describeProblems(order)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function describeProblems({
  duplicateCount,
  errorCount,
}: OrderSummary): string {
  return [
    errorCount > 0 && `помилки: ${errorCount}`,
    duplicateCount > 0 && `дублікати: ${duplicateCount}`,
  ]
    .filter(Boolean)
    .join(", ");
}
