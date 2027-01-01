import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import { type ConsoleStreamState, useConsoleStream } from "./useConsoleStream";

type LiveQuery = {
  path: string;
  schemas: Record<string, z.ZodType>;
  queryKey: QueryKey;
};

export function useLiveQuery({
  path,
  schemas,
  queryKey,
}: LiveQuery): ConsoleStreamState {
  const queryClient = useQueryClient();

  return useConsoleStream({
    path,
    schemas,
    onMessage: (data) => {
      queryClient.setQueryData(queryKey, data);
    },
    onOpen: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });
}
