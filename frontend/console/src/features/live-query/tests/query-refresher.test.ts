import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { createQueryRefresher } from "@/features/live-query/query-refresher";

it("shows the last change when changes come during a slow load", async () => {
  const queryClient = new QueryClient();
  const queryKey = ["orders"];
  let saved = 0;
  let loadCount = 0;
  const loads: (() => void)[] = [];
  const stopWatching = new QueryObserver(queryClient, {
    queryKey,
    queryFn: () => {
      loadCount += 1;
      const answer = saved;
      return new Promise<number>((resolve) => {
        loads.push(() => resolve(answer));
      });
    },
  }).subscribe(() => undefined);
  const refresh = createQueryRefresher(queryClient, queryKey);
  const answerLoad = async (): Promise<void> => {
    await expect.poll(() => loads.length).toBe(1);
    loads.shift()?.();
  };

  saved = 1;
  const refreshed = refresh();
  saved = 2;
  void refresh();
  void refresh();
  await answerLoad();
  await answerLoad();
  await refreshed;

  expect(queryClient.getQueryData(queryKey)).toBe(2);
  expect(loadCount).toBe(2);
  stopWatching();
});
