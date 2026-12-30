import type { OrderSummary } from "@eshop/shared/contracts";
import styles from "./OrderStatus.module.scss";

const STATUS_LABELS: Record<OrderSummary["status"], string> = {
  created: "Створено",
  reserved: "Товар зарезервовано",
  payment: "Чекає оплати",
  confirmed: "Підтверджено",
  cancelled: "Скасовано",
};

const REASON_LABELS: Record<
  NonNullable<OrderSummary["cancelReason"]>,
  string
> = {
  OUT_OF_STOCK: "немає товару",
  PAYMENT_FAILED: "оплата не пройшла",
  PAYMENT_TIMEOUT: "час на оплату минув",
};

type OrderStatusProps = Pick<OrderSummary, "status" | "cancelReason">;

export function OrderStatus({ status, cancelReason }: OrderStatusProps) {
  return (
    <span className={styles.status} data-status={status}>
      {STATUS_LABELS[status]}
      {cancelReason && `: ${REASON_LABELS[cancelReason]}`}
    </span>
  );
}
