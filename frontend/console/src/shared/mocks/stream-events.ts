import { HttpResponse } from "msw";

type Unsubscribe = () => void;

export function streamEvents(
  eventName: string,
  subscribe: (send: (data: unknown) => void) => Unsubscribe,
): Response {
  const encoder = new TextEncoder();
  let unsubscribe: Unsubscribe | undefined;

  const body = new ReadableStream<Uint8Array>({
    start: (controller) => {
      controller.enqueue(encoder.encode(": connected\n\n"));
      unsubscribe = subscribe((data) =>
        controller.enqueue(
          encoder.encode(
            `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`,
          ),
        ),
      );
    },
    cancel: () => unsubscribe?.(),
  });

  return new HttpResponse(body, {
    headers: { "Content-Type": "text/event-stream" },
  });
}
