"use client";

import { Button } from "@eshop/shared/frontend";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { QueryError } from "@/components/QueryError/QueryError";
import { deadLettersQueryOptions } from "@/entities/dead-letter/dead-letter.queries";
import { DeadLetterActions } from "@/features/dead-letter-actions/components/DeadLetterActions/DeadLetterActions";
import { DeadLettersTable } from "@/screens/dead-letters/components/DeadLettersTable/DeadLettersTable";
import styles from "./DeadLettersScreen.module.scss";

export function DeadLettersScreen() {
  const [checked, setChecked] = useState<number[]>([]);
  const {
    data,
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
        <Button variant="soft" disabled={isFetching} onClick={() => refetch()}>
          Оновити
        </Button>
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
          disabled={isFetching}
          onClick={() => fetchNextPage()}
        >
          {isFetchingNextPage ? "Завантажуємо…" : "Показати старіші"}
        </Button>
      )}
    </>
  );
}
