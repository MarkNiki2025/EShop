import { infiniteQueryOptions } from "@tanstack/react-query";
import { getDeadLetters } from "@/entities/dead-letter/dead-letter.api";

export const deadLettersQueryOptions = infiniteQueryOptions({
  queryKey: ["dead-letters"],
  queryFn: ({ pageParam: before }) => getDeadLetters(before),
  initialPageParam: undefined as number | undefined,
  getNextPageParam: ({ deadLetters, hasMore }) =>
    hasMore ? deadLetters.at(-1)?.position : undefined,
});
