import {
  type KafkaMessage,
  type KafkaMessageFilters,
  kafkaMessageStreamSchemas,
} from "@eshop/shared/contracts";
import { connectEventStream } from "@eshop/shared/frontend";
import type { QueryClient } from "@tanstack/react-query";
import {
  getKafkaMessages,
  getKafkaMessagesStreamUrl,
} from "@/entities/kafka-message/kafka-message.api";
import { kafkaMessagesQueryOptions } from "@/entities/kafka-message/kafka-message.queries";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";
import {
  addNewerMessages,
  getNewestPosition,
} from "@/features/events-feed/model/message-pages";
import { loadNewerMessages } from "@/features/events-feed/model/newer-messages";

const SHOW_INTERVAL_MS = 250;

type EventsFeedOptions = {
  queryClient: QueryClient;
  filters: KafkaMessageFilters;
  onOpen: () => void;
  onLost: () => void;
};

export function connectEventsFeed({
  queryClient,
  filters,
  onOpen,
  onLost,
}: EventsFeedOptions): () => void {
  const queryOptions = kafkaMessagesQueryOptions(filters);
  const { queryKey } = queryOptions;
  let waiting: KafkaMessage[] = [];
  let isCatchingUp = true;
  let isStopped = false;

  const showWaiting = (): void => {
    const query = queryClient.getQueryState(queryKey);
    const canShow = query?.data && query.fetchStatus === "idle";
    if (isStopped || isCatchingUp || !canShow || waiting.length === 0) {
      return;
    }

    const newer = waiting;
    waiting = [];
    queryClient.setQueryData(
      queryKey,
      (data) => data && addNewerMessages(data, newer),
    );
  };

  const loadMissed = async (): Promise<KafkaMessage[] | undefined> => {
    const data = await queryClient.ensureInfiniteQueryData(queryOptions);
    const newestPosition = getNewestPosition(data);
    return newestPosition === undefined
      ? undefined
      : loadNewerMessages(newestPosition, (after) =>
          getKafkaMessages(filters, { after }),
        );
  };

  const catchUp = async (): Promise<void> => {
    isCatchingUp = true;
    const missed = await loadMissed().catch(() => undefined);
    if (isStopped) {
      return;
    }

    if (missed) {
      waiting.push(...missed);
    } else {
      await queryClient.resetQueries({ queryKey, exact: true });
    }
    isCatchingUp = false;
    showWaiting();
  };

  const timer = setInterval(showWaiting, SHOW_INTERVAL_MS);
  const disconnect = connectEventStream({
    url: getKafkaMessagesStreamUrl(filters),
    schemas: kafkaMessageStreamSchemas,
    handlers: { "kafka.message": (message) => waiting.push(message) },
    onOpen: () => {
      onOpen();
      void catchUp();
    },
    onLost,
    beforeReconnect: () =>
      queryClient.prefetchQuery({ ...operatorQueryOptions, staleTime: 0 }),
  });

  return () => {
    isStopped = true;
    clearInterval(timer);
    disconnect();
  };
}
