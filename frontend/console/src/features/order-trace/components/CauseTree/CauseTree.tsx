import type { KafkaMessage } from "@eshop/shared/contracts";
import {
  buildCauseTrees,
  type CauseNode,
} from "@/features/order-trace/model/order-trace";
import styles from "./CauseTree.module.scss";

function CauseList({ nodes }: { nodes: CauseNode[] }) {
  return (
    <ul className={styles.list}>
      {nodes.map(({ message, copyCount, hasLostCause, results }) => (
        <li key={message.position}>
          <p>
            <strong>{message.event?.type}</strong>{" "}
            <span>{message.service ?? "невідомий сервіс"}</span>
            {copyCount > 1 && (
              <span className={styles.warning}> копій: {copyCount}</span>
            )}
            {hasLostCause && (
              <span className={styles.warning}> причина невідома</span>
            )}
          </p>
          {results.length > 0 && <CauseList nodes={results} />}
        </li>
      ))}
    </ul>
  );
}

export function CauseTree({ messages }: { messages: KafkaMessage[] }) {
  return (
    <div className={styles.tree}>
      <CauseList nodes={buildCauseTrees(messages)} />
    </div>
  );
}
