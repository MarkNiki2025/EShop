const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 16_000];

export const LONGEST_RETRY_DELAY_MS = Math.max(...RETRY_DELAYS_MS);

export function findRetryDelay(failedAttempts: number): number | undefined {
  return RETRY_DELAYS_MS[failedAttempts - 1];
}
