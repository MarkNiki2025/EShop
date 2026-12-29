import type { OrderStatus } from "@eshop/shared/contracts";
import { useTranslations } from "next-intl";
import styles from "./OrderStages.module.scss";

const STAGES = [
  "created",
  "reserved",
  "payment",
  "confirmed",
] as const satisfies OrderStatus[];

type OrderStagesProps = { status: (typeof STAGES)[number] };

export function OrderStages({ status }: OrderStagesProps) {
  const t = useTranslations("order.status");
  const currentIndex = STAGES.indexOf(status);

  return (
    <ol className={styles.stages}>
      {STAGES.map((stage, index) => (
        <li
          key={stage}
          className={styles.stage}
          data-reached={index <= currentIndex}
          aria-current={index === currentIndex ? "step" : undefined}
        >
          {t(stage)}
        </li>
      ))}
    </ol>
  );
}
