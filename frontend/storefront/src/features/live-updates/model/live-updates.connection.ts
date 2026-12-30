import {
  type LiveUpdateName,
  liveUpdateSchemas,
} from "@eshop/shared/contracts";
import type { z } from "zod";

const FIRST_RETRY_MS = 1_000;
const MAX_RETRY_MS = 30_000;

export type LiveUpdateHandlers = {
  [Name in LiveUpdateName]: (
    update: z.infer<(typeof liveUpdateSchemas)[Name]>,
  ) => void;
};

type ConnectionOptions = {
  url: string;
  handlers: LiveUpdateHandlers;
  onOpen: () => void;
  onLost: () => void;
  beforeReconnect: () => Promise<void>;
};

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function connectLiveUpdates({
  url,
  handlers,
  onOpen,
  onLost,
  beforeReconnect,
}: ConnectionOptions) {
  let source: EventSource;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let retryDelay = FIRST_RETRY_MS;
  let isStopped = false;

  const listen = <Name extends LiveUpdateName>(name: Name) => {
    source.addEventListener(name, ({ data }: MessageEvent<string>) => {
      const result = liveUpdateSchemas[name].safeParse(parseJson(data));
      if (result.success) {
        handlers[name](
          result.data as z.infer<(typeof liveUpdateSchemas)[Name]>,
        );
      }
    });
  };

  const reconnect = async (): Promise<void> => {
    await beforeReconnect();
    if (!isStopped) {
      connect();
    }
  };

  const connect = () => {
    source = new EventSource(url, { withCredentials: true });
    listen("product.stock");
    listen("order.status");

    source.onopen = () => {
      retryDelay = FIRST_RETRY_MS;
      onOpen();
    };
    source.onerror = () => {
      onLost();
      if (source.readyState === EventSource.CLOSED) {
        retryTimer = setTimeout(reconnect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
      }
    };
  };

  connect();

  return () => {
    isStopped = true;
    clearTimeout(retryTimer);
    source.close();
  };
}
