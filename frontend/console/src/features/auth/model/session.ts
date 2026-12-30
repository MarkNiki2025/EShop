import type { Operator } from "@eshop/shared/contracts";
import type { QueryClient } from "@tanstack/react-query";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";

const [OPERATOR_KEY] = operatorQueryOptions.queryKey;

export function startSession(
  queryClient: QueryClient,
  operator: Operator,
): void {
  queryClient.setQueryData(operatorQueryOptions.queryKey, operator);
}

export function endSession(queryClient: QueryClient): void {
  queryClient.setQueryData(operatorQueryOptions.queryKey, null);
  queryClient.removeQueries({
    predicate: ({ queryKey }) => queryKey[0] !== OPERATOR_KEY,
  });
}
