"use client";

import { Button } from "@eshop/shared/frontend";
import { useQuery } from "@tanstack/react-query";
import { QueryError } from "@/components/QueryError/QueryError";
import { topicsQueryOptions } from "@/entities/topic/topic.queries";
import { LagChart } from "@/features/consumer-lag/components/LagChart/LagChart";
import { TopicsTable } from "@/screens/topics/TopicsTable";
import styles from "./TopicsScreen.module.scss";

export function TopicsScreen() {
  const {
    data: topics,
    error,
    isFetching,
    refetch,
  } = useQuery(topicsQueryOptions);

  return (
    <>
      <div className={styles.heading}>
        <h1>Топіки</h1>
        <Button variant="soft" disabled={isFetching} onClick={() => refetch()}>
          Оновити
        </Button>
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
