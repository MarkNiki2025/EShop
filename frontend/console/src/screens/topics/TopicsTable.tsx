import type { ConsumerGroup, Topic } from "@eshop/shared/contracts";
import { getGroupLag } from "@/features/consumer-lag/model/consumer-lag";
import styles from "./TopicsScreen.module.scss";

function PartitionList({
  partitions,
  endOffsets,
}: {
  partitions: ConsumerGroup["partitions"];
  endOffsets: Map<number, string>;
}) {
  return (
    <ul>
      {partitions.map(({ partition, committedOffset, lag }) => (
        <li key={partition}>
          партиція {partition}: {committedOffset ?? "ще не читала"} із{" "}
          {endOffsets.get(partition) ?? "?"}, lag {lag}
        </li>
      ))}
    </ul>
  );
}

function TopicRows({ topic }: { topic: Topic }) {
  const { name, messagesPerMinute, partitions, groups } = topic;
  const endOffsets = new Map(
    partitions.map(({ partition, endOffset }) => [partition, endOffset]),
  );
  const rowSpan = Math.max(groups.length, 1);
  const topicCells = (
    <>
      <th scope="rowgroup" rowSpan={rowSpan}>
        {name}
      </th>
      <td rowSpan={rowSpan} className={styles.number}>
        {messagesPerMinute ?? "немає даних"}
      </td>
      <td rowSpan={rowSpan} className={styles.number}>
        {partitions.length}
      </td>
    </>
  );

  if (groups.length === 0) {
    return (
      <tbody>
        <tr>
          {topicCells}
          <td colSpan={3}>Ніхто не читає</td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody>
      {groups.map((group, index) => (
        <tr key={group.id}>
          {index === 0 && topicCells}
          <td>
            <details>
              <summary>{group.id}</summary>
              <PartitionList
                partitions={group.partitions}
                endOffsets={endOffsets}
              />
            </details>
          </td>
          <td className={styles.number}>{getGroupLag(group)}</td>
          <td className={styles.number}>
            {group.p95ProcessingMs === null
              ? "немає даних"
              : `${Math.round(group.p95ProcessingMs)} мс`}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

export function TopicsTable({ topics }: { topics: Topic[] }) {
  return (
    <div className={styles.viewport}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Топік</th>
            <th scope="col" className={styles.number}>
              Повідомлень за хвилину
            </th>
            <th scope="col" className={styles.number}>
              Партицій
            </th>
            <th scope="col">Група</th>
            <th scope="col" className={styles.number}>
              Lag зараз
            </th>
            <th
              scope="col"
              className={styles.number}
              title="95% повідомлень обробляються не довше"
            >
              Обробка, p95
            </th>
          </tr>
        </thead>
        {topics.map((topic) => (
          <TopicRows key={topic.name} topic={topic} />
        ))}
      </table>
    </div>
  );
}
