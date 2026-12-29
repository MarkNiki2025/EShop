import { QueryClient } from "@tanstack/react-query";
import { getErrorCode } from "@/shared/api/error-code";

const MAX_RETRIES = 2;
const RETRYABLE_CODES = new Set(["NETWORK_ERROR", "INTERNAL_ERROR"]);

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          failureCount < MAX_RETRIES &&
          RETRYABLE_CODES.has(getErrorCode(error)),
      },
    },
  });
}
