import { connectEventStream } from "@eshop/shared/frontend";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";
import type { z } from "zod";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";

type ConsoleStream = {
  path: string;
  schemas: Record<string, z.ZodType>;
  onMessage: (data: unknown) => void;
  onOpen: () => void;
};

export type ConsoleStreamState = { isLost: boolean };

export function useConsoleStream({
  path,
  schemas,
  onMessage,
  onOpen,
}: ConsoleStream): ConsoleStreamState {
  const queryClient = useQueryClient();
  const [isLost, setIsLost] = useState(false);
  const receiveMessage = useEffectEvent(onMessage);
  const confirmOpen = useEffectEvent(() => {
    setIsLost(false);
    onOpen();
  });

  useEffect(
    () =>
      connectEventStream({
        url: `${process.env.NEXT_PUBLIC_API_URL}${path}`,
        schemas,
        handlers: Object.fromEntries(
          Object.keys(schemas).map((name) => [
            name,
            (data: unknown) => receiveMessage(data),
          ]),
        ),
        onOpen: () => confirmOpen(),
        onLost: () => setIsLost(true),
        beforeReconnect: () =>
          queryClient.prefetchQuery({ ...operatorQueryOptions, staleTime: 0 }),
      }),
    [queryClient, path, schemas],
  );

  return { isLost };
}
