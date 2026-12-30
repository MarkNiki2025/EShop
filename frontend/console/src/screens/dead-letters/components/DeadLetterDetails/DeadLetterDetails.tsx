import { type DeadLetter, eventTopics } from "@eshop/shared/contracts";
import Link from "next/link";
import { shortenId } from "@/shared/lib/shorten-id";
import styles from "./DeadLetterDetails.module.scss";

export function DeadLetterDetails({ deadLetter }: { deadLetter: DeadLetter }) {
  const { topic, partition, offset, key, event, rawValue } = deadLetter;
  const orderId = topic === eventTopics.ProductChanged ? null : key;

  return (
    <div className={styles.details}>
      <dl>
        <div>
          <dt>Звідки</dt>
          <dd>
            {topic}, партиція {partition}, offset {offset}
          </dd>
        </div>
        {orderId && (
          <div>
            <dt>Замовлення</dt>
            <dd>
              <Link href={`/orders/${orderId}`}>{shortenId(orderId)}</Link>
            </dd>
          </div>
        )}
        {event && (
          <div>
            <dt>correlationId</dt>
            <dd>
              <Link href={`/events?correlationId=${event.correlationId}`}>
                {shortenId(event.correlationId)}
              </Link>
            </dd>
          </div>
        )}
      </dl>
      <pre>{event ? JSON.stringify(event, null, 2) : rawValue}</pre>
    </div>
  );
}
