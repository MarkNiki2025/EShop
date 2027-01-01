import type { QueryClient, QueryKey } from "@tanstack/react-query";

export function createQueryRefresher(
  queryClient: QueryClient,
  queryKey: QueryKey,
): () => Promise<void> {
  const filters = { queryKey, exact: true };
  const isBusy = (): boolean => queryClient.isFetching(filters) > 0;
  let isRefreshing = false;
  let isRequestedAgain = false;

  const refreshUntilFresh = async (): Promise<void> => {
    let wasBusy: boolean;
    do {
      isRequestedAgain = false;
      wasBusy = isBusy();
      await queryClient.invalidateQueries(filters, { cancelRefetch: false });
    } while (isRequestedAgain || wasBusy || isBusy());
  };

  return async () => {
    if (isRefreshing) {
      isRequestedAgain = true;
      return;
    }
    isRefreshing = true;
    try {
      await refreshUntilFresh();
    } finally {
      isRefreshing = false;
    }
  };
}
