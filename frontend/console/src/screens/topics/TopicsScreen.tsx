"use client";

import { topicStreamSchemas } from "@eshop/shared/contracts";
import { useQuery } from "@tanstack/react-query";
import { QueryError } from "@/components/QueryError/QueryError";
import { topicsQueryOptions } from "@/entities/topic/topic.queries";
import { LagChart } from "@/features/consumer-lag/components/LagChart/LagChart";
import { useLiveQuery } from "@/features/live-query/useLiveQuery";
import { TopicsTable } from "@/screens/topics/TopicsTable";
import { formatClock } from "@/shared/lib/format-time";
import styles from "./TopicsScreen.module.scss";

const LIVE_TOPICS = {
  path: "/ops/topics/stream",
  schemas: topicStreamSchemas,
  queryKey: topicsQueryOptions.queryKey,
};

export function TopicsScreen() {
  const { isLost } = useLiveQuery(LIVE_TOPICS);
  const {
    data: topics,
    dataUpdatedAt,
    error,
    isFetching,
    refetch,
  } = useQuery(topicsQueryOptions);

  return (
    <>
      <div className={styles.heading}>
        <h1>Топіки</h1>
        {topics && (
          <p className={styles.state} data-state={isLost ? "lost" : "live"}>
            <span role="status">
              {isLost ? "Зв'язок втрачено, відновлюємо" : "Наживо"}
            </span>
            , дані за {formatClock(dataUpdatedAt)}
          </p>
        )}
      </div>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!topics && !error && <p>Завантаження…</p>}
      {topics && (
        <>
          <LagChart topics={topics} />
          <TopicsTable topics={topics} />
        </>
      )}
    </>
  );
}
