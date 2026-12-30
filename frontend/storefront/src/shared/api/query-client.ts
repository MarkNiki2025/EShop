import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { getErrorCode } from "@/shared/api/error-code";

const MAX_RETRIES = 2;
const RETRYABLE_CODES = new Set(["NETWORK_ERROR", "INTERNAL_ERROR"]);

export function createQueryClient(
  onUnauthorized: (queryClient: QueryClient) => void,
): QueryClient {
  const onError = (error: Error): void => {
    if (getErrorCode(error) === "UNAUTHORIZED") {
      onUnauthorized(queryClient);
    }
  };
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          failureCount < MAX_RETRIES &&
          RETRYABLE_CODES.has(getErrorCode(error)),
      },
    },
  });
  return queryClient;
}
