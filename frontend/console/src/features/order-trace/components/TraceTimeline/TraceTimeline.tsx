import type { EventHandling, OrderTrace } from "@eshop/shared/contracts";
import { listTraceSteps } from "@/features/order-trace/model/order-trace";
import { formatTime } from "@/shared/lib/format-time";
import styles from "./TraceTimeline.module.scss";

const secondsFormat = new Intl.NumberFormat("uk", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function describeHandling({
  service,
  outcome,
  attempt,
  error,
}: EventHandling): string {
  const texts: Record<EventHandling["outcome"], string> = {
    processed:
      attempt > 1
        ? `${service}: оброблено зі спроби ${attempt}`
        : `${service}: оброблено`,
    duplicate: `${service}: дублікат пропущено`,
    retry: `${service}: спроба ${attempt} невдала. ${error ?? ""}`,
    "dead-letter": `${service}: не оброблено, повідомлення в DLQ. ${error ?? ""}`,
  };
  return texts[outcome];
}

type TraceTimelineProps = Pick<OrderTrace, "messages" | "handlings">;

export function TraceTimeline({ messages, handlings }: TraceTimelineProps) {
  return (
    <ol className={styles.timeline}>
      {listTraceSteps({ messages, handlings }).map((step) => (
        <li key={step.message.position} className={styles.step}>
          <time
            dateTime={step.message.receivedAt}
            title={formatTime(step.message.receivedAt)}
            className={styles.time}
          >
            +{secondsFormat.format(step.elapsedMs / 1_000)} с
          </time>
          <div>
            <h3>
              {step.message.event?.type ?? "Не прочитано"}
              {step.message.isDuplicate && (
                <span className={styles.duplicate}> дублікат</span>
              )}
            </h3>
            <p className={styles.source}>
              {step.message.service ?? "невідомий сервіс"} →{" "}
              {step.message.topic}, партиція {step.message.partition}, offset{" "}
              {step.message.offset}
            </p>
            {step.message.error && (
              <p className={styles.error}>{step.message.error}</p>
            )}
            <ul>
              {step.handlings.map((handling) => (
                <li
                  key={`${handling.service}-${handling.attempt}`}
                  data-outcome={handling.outcome}
                >
                  {describeHandling(handling)}
                </li>
              ))}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  );
}
