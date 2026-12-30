import type { LogLine } from "@eshop/shared/contracts";
import { formatTime } from "@/shared/lib/format-time";
import styles from "./TraceLogs.module.scss";

export function TraceLogs({ logs }: { logs: LogLine[] }) {
  if (logs.length === 0) {
    return <p>Логів для цього замовлення немає.</p>;
  }

  return (
    <ol className={styles.logs}>
      {logs.map(({ loggedAt, level, service, message }) => (
        <li key={`${loggedAt}-${service}-${message}`} data-level={level}>
          <time dateTime={loggedAt}>{formatTime(loggedAt)}</time>
          <span>{level}</span>
          <span>{service}</span>
          <span>{message}</span>
        </li>
      ))}
    </ol>
  );
}
