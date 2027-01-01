import { connectEventStream } from "@eshop/shared/frontend";
import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { z } from "zod";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";

export type LiveQuery = {
  path: string;
  schemas: Record<string, z.ZodType>;
  queryKey: QueryKey;
};

type LiveQueryState = { isLost: boolean };

export function useLiveQuery(query: LiveQuery): LiveQueryState {
  const queryClient = useQueryClient();
  const [isLost, setIsLost] = useState(false);

  useEffect(() => {
    const { path, schemas, queryKey } = query;
    const saveData = (data: unknown): void => {
      queryClient.setQueryData(queryKey, data);
    };

    return connectEventStream({
      url: `${process.env.NEXT_PUBLIC_API_URL}${path}`,
      schemas,
      handlers: Object.fromEntries(
        Object.keys(schemas).map((name) => [name, saveData]),
      ),
      onOpen: () => {
        setIsLost(false);
        void queryClient.invalidateQueries({ queryKey });
      },
      onLost: () => setIsLost(true),
      beforeReconnect: () =>
        queryClient.prefetchQuery({ ...operatorQueryOptions, staleTime: 0 }),
    });
  }, [queryClient, query]);

  return { isLost };
}
