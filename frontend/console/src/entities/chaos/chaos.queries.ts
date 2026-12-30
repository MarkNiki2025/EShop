import { queryOptions } from "@tanstack/react-query";
import { getChaos } from "@/entities/chaos/chaos.api";

const ACTIVE_RUN_REFETCH_MS = 1_000;

export const chaosQueryOptions = queryOptions({
  queryKey: ["chaos"],
  queryFn: getChaos,
  refetchInterval: ({ state }) =>
    state.data?.lastRun?.finishedAt === null ? ACTIVE_RUN_REFETCH_MS : false,
});
