"use client";

import { Button } from "@eshop/shared/frontend";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { QueryError } from "@/components/QueryError/QueryError";
import { kafkaMessagesQueryOptions } from "@/entities/kafka-message/kafka-message.queries";
import { useEventsFeed } from "@/features/events-feed/model/useEventsFeed";
import { useEventsFilters } from "@/features/events-feed/model/useEventsFilters";
import { EventsFilters } from "@/screens/events/components/EventsFilters/EventsFilters";
import { EventsTable } from "@/screens/events/components/EventsTable/EventsTable";
import { downloadJson } from "@/shared/lib/download-json";
import styles from "./EventsScreen.module.scss";

const FEED_TEXTS = {
  live: "Наживо",
  paused: "Пауза. Нові події з'являться після продовження.",
  lost: "Зв'язок втрачено, відновлюємо",
};

export function EventsScreen() {
  const { values, filters, changeFilters, resetFilters } = useEventsFilters();
  const { isPaused, isLost, togglePause } = useEventsFeed(filters);
  const {
    data,
    error,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery(kafkaMessagesQueryOptions(filters));
  const messages = useMemo(
    () => data?.pages.flatMap((page) => page.messages) ?? [],
    [data],
  );

  const loadOlder = useCallback(() => void fetchNextPage(), [fetchNextPage]);
  const selectCorrelation = useCallback(
    (correlationId: string) => changeFilters({ correlationId }),
    [changeFilters],
  );

  const getFeedState = (): keyof typeof FEED_TEXTS => {
    if (isPaused) {
      return "paused";
    }
    return isLost ? "lost" : "live";
  };
  const feedState = getFeedState();

  return (
    <>
      <h1>Події</h1>
      <EventsFilters
        values={values}
        onChange={changeFilters}
        onReset={resetFilters}
      />
      <div className={styles.toolbar}>
        <p role="status" data-state={feedState}>
          {FEED_TEXTS[feedState]}
        </p>
        <Button variant="soft" onClick={togglePause}>
          {isPaused ? "Продовжити" : "Пауза"}
        </Button>
        <Button
          variant="soft"
          disabled={messages.length === 0}
          onClick={() => downloadJson("events.json", messages)}
        >
          Завантажити JSON
        </Button>
      </div>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!data && !error && <p>Завантаження…</p>}
      {data && (
        <EventsTable
          messages={messages}
          hasOlder={hasNextPage}
          isLoadingOlder={isFetchingNextPage}
          onOlderNeeded={loadOlder}
          onCorrelationSelect={selectCorrelation}
        />
      )}
    </>
  );
}
