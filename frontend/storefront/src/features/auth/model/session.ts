import type { Customer } from "@eshop/shared/contracts";
import type { QueryClient } from "@tanstack/react-query";
import { orderKeys } from "@/entities/order/order.queries";
import { profileQueryOptions } from "@/entities/profile/profile.queries";

export function startSession(
  queryClient: QueryClient,
  customer: Customer,
): void {
  queryClient.removeQueries({ queryKey: orderKeys.all });
  queryClient.setQueryData(profileQueryOptions.queryKey, customer);
}

export function endSession(queryClient: QueryClient): void {
  queryClient.setQueryData(profileQueryOptions.queryKey, null);
  queryClient.removeQueries({ queryKey: orderKeys.all });
}
