import type { z } from "zod";

const FIRST_RETRY_MS = 1_000;
const MAX_RETRY_MS = 30_000;

type MessageSchemas = Record<string, z.ZodType>;

export type EventStreamHandlers<Schemas extends MessageSchemas> = {
  [Name in keyof Schemas]: (message: z.infer<Schemas[Name]>) => void;
};

type ConnectionOptions<Schemas extends MessageSchemas> = {
  url: string;
  schemas: Schemas;
  handlers: EventStreamHandlers<Schemas>;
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

export function connectEventStream<Schemas extends MessageSchemas>({
  url,
  schemas,
  handlers,
  onOpen,
  onLost,
  beforeReconnect,
}: ConnectionOptions<Schemas>): () => void {
  let source: EventSource | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let retryDelay = FIRST_RETRY_MS;
  let isStopped = false;

  const listen = <Name extends keyof Schemas & string>(
    stream: EventSource,
    name: Name,
    schema: Schemas[Name],
  ): void => {
    stream.addEventListener(name, ({ data }: MessageEvent<string>) => {
      const result = schema.safeParse(parseJson(data));
      if (result.success) {
        handlers[name](result.data as z.infer<Schemas[Name]>);
      }
    });
  };

  const canConnect = (): boolean =>
    !isStopped &&
    !document.hidden &&
    (!source || source.readyState === EventSource.CLOSED);

  const reconnect = async (): Promise<void> => {
    await beforeReconnect();
    if (canConnect()) {
      connect();
    }
  };

  const connect = (): void => {
    const stream = new EventSource(url, { withCredentials: true });
    source = stream;
    for (const [name, schema] of Object.entries(schemas)) {
      listen(stream, name, schema as Schemas[string]);
    }

    stream.onopen = () => {
      retryDelay = FIRST_RETRY_MS;
      onOpen();
    };
    stream.onerror = () => {
      onLost();
      if (stream.readyState === EventSource.CLOSED) {
        retryTimer = setTimeout(reconnect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
      }
    };
  };

  const disconnect = (): void => {
    clearTimeout(retryTimer);
    source?.close();
  };

  const followVisibility = (): void => {
    if (document.hidden) {
      disconnect();
    } else {
      void reconnect();
    }
  };

  document.addEventListener("visibilitychange", followVisibility);
  if (canConnect()) {
    connect();
  }

  return () => {
    isStopped = true;
    document.removeEventListener("visibilitychange", followVisibility);
    disconnect();
  };
}
