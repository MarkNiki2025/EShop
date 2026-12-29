import type { Order } from "@eshop/shared/contracts";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { usePriceFormat } from "@/shared/lib/usePriceFormat";
import styles from "./OrderCard.module.scss";

export function OrderCard({ order }: { order: Order }) {
  const t = useTranslations("order.status");
  const format = useFormatter();
  const formatPrice = usePriceFormat();

  return (
    <li>
      <Link href={`/orders/${order.id}`} className={styles.card}>
        <span className={styles.date}>
          {format.dateTime(new Date(order.createdAt), {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </span>
        <span className={styles.names}>
          {order.items.map(({ name }) => name).join(", ")}
        </span>
        <span className={styles.status} data-status={order.status}>
          {t(order.status)}
        </span>
        <span className={styles.total}>{formatPrice(order.total)}</span>
      </Link>
    </li>
  );
}
