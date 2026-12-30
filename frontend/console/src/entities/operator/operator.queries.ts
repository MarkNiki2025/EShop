import { queryOptions } from "@tanstack/react-query";
import { getOperator } from "@/entities/operator/operator.api";

const OPERATOR_STALE_MS = 5 * 60_000;

export const operatorQueryOptions = queryOptions({
  queryKey: ["operator"],
  queryFn: getOperator,
  staleTime: OPERATOR_STALE_MS,
});
