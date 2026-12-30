import type { KafkaMessageFilters } from "@eshop/shared/contracts";
import { infiniteQueryOptions } from "@tanstack/react-query";
import { getKafkaMessages } from "@/entities/kafka-message/kafka-message.api";

const FIRST_PAGE: number | undefined = undefined;

export const kafkaMessagesQueryOptions = (filters: KafkaMessageFilters) =>
  infiniteQueryOptions({
    queryKey: ["kafka-messages", filters],
    queryFn: ({ pageParam: before }) => getKafkaMessages(filters, { before }),
    initialPageParam: FIRST_PAGE as number | undefined,
    getNextPageParam: ({ messages, hasMore }) =>
      hasMore ? messages.at(-1)?.position : undefined,
    staleTime: Number.POSITIVE_INFINITY,
  });
