import { formatClock } from "@/shared/lib/format-time";
import styles from "./LiveStatus.module.scss";

type LiveStatusProps = { isLost: boolean; updatedAt: number };

export function LiveStatus({ isLost, updatedAt }: LiveStatusProps) {
  return (
    <p className={styles.status} data-state={isLost ? "lost" : "live"}>
      <span role="status">
        {isLost ? "Зв'язок втрачено, відновлюємо" : "Наживо"}
      </span>
      , дані за {formatClock(updatedAt)}
    </p>
  );
}
