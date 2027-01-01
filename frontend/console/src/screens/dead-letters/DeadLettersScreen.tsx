"use client";

import { Button } from "@eshop/shared/frontend";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LiveStatus } from "@/components/LiveStatus/LiveStatus";
import { QueryError } from "@/components/QueryError/QueryError";
import { deadLettersQueryOptions } from "@/entities/dead-letter/dead-letter.queries";
import { DeadLetterActions } from "@/features/dead-letter-actions/components/DeadLetterActions/DeadLetterActions";
import { useLiveRefresh } from "@/features/live-query/useLiveRefresh";
import { DeadLettersTable } from "@/screens/dead-letters/components/DeadLettersTable/DeadLettersTable";
import styles from "./DeadLettersScreen.module.scss";

const LIVE_DEAD_LETTERS = {
  path: "/ops/dead-letters/stream",
  queryKey: deadLettersQueryOptions.queryKey,
};

export function DeadLettersScreen() {
  const { isLost } = useLiveRefresh(LIVE_DEAD_LETTERS);
  const [checked, setChecked] = useState<number[]>([]);
  const {
    data,
    dataUpdatedAt,
    error,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery(deadLettersQueryOptions);
  const deadLetters = data?.pages.flatMap((page) => page.deadLetters) ?? [];
  const selected = deadLetters
    .filter(
      ({ position, status }) =>
        status === "pending" && checked.includes(position),
    )
    .map(({ position }) => position);

  return (
    <>
      <div className={styles.heading}>
        <h1>Зламані повідомлення</h1>
        {data && <LiveStatus isLost={isLost} updatedAt={dataUpdatedAt} />}
      </div>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!data && !error && <p>Завантаження…</p>}
      {data && deadLetters.length === 0 && (
        <p>Зламаних повідомлень немає, усе оброблено.</p>
      )}
      {deadLetters.length > 0 && (
        <>
          <DeadLetterActions
            positions={selected}
            onDone={() => setChecked([])}
          />
          <DeadLettersTable
            deadLetters={deadLetters}
            selected={selected}
            onSelectedChange={setChecked}
          />
        </>
      )}
      {hasNextPage && (
        <Button
          variant="soft"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage ? "Завантажуємо…" : "Показати старіші"}
        </Button>
      )}
    </>
  );
}
