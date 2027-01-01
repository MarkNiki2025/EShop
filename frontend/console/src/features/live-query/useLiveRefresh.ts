import { changeStreamSchemas } from "@eshop/shared/contracts";
import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { createQueryRefresher } from "./query-refresher";
import { type ConsoleStreamState, useConsoleStream } from "./useConsoleStream";

export type LiveRefresh = { path: string; queryKey: QueryKey };

export function useLiveRefresh(live: LiveRefresh): ConsoleStreamState {
  const queryClient = useQueryClient();
  const refresh = useMemo(
    () => createQueryRefresher(queryClient, live.queryKey),
    [queryClient, live],
  );

  return useConsoleStream({
    path: live.path,
    schemas: changeStreamSchemas,
    onMessage: () => void refresh(),
    onOpen: () => void refresh(),
  });
}
