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
  let source: EventSource;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let retryDelay = FIRST_RETRY_MS;
  let isStopped = false;

  const listen = <Name extends keyof Schemas & string>(
    name: Name,
    schema: Schemas[Name],
  ): void => {
    source.addEventListener(name, ({ data }: MessageEvent<string>) => {
      const result = schema.safeParse(parseJson(data));
      if (result.success) {
        handlers[name](result.data as z.infer<Schemas[Name]>);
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
    for (const [name, schema] of Object.entries(schemas)) {
      listen(name, schema as Schemas[string]);
    }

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
