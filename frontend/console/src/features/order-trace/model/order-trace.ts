import type {
  EventHandling,
  KafkaMessage,
  OrderTrace,
} from "@eshop/shared/contracts";

export type TraceStep = {
  message: KafkaMessage;
  handlings: EventHandling[];
  elapsedMs: number;
};

export type CauseNode = {
  message: KafkaMessage;
  copyCount: number;
  hasLostCause: boolean;
  results: CauseNode[];
};

export function listTraceSteps({
  messages,
  handlings,
}: Pick<OrderTrace, "messages" | "handlings">): TraceStep[] {
  const ordered = sortByTime(messages);
  const startedAt = Date.parse(ordered[0]?.receivedAt ?? "");

  return ordered.map((message) => ({
    message,
    handlings: handlings.filter(
      ({ eventId, outcome }) =>
        eventId === message.event?.id &&
        (outcome === "duplicate") === message.isDuplicate,
    ),
    elapsedMs: Date.parse(message.receivedAt) - startedAt,
  }));
}

export function buildCauseTrees(messages: KafkaMessage[]): CauseNode[] {
  const nodes = new Map<string, CauseNode>();
  for (const message of sortByTime(messages)) {
    const eventId = message.event?.id;
    const node = eventId && nodes.get(eventId);
    if (node) {
      node.copyCount += 1;
    } else if (eventId) {
      nodes.set(eventId, {
        message,
        copyCount: 1,
        hasLostCause: false,
        results: [],
      });
    }
  }

  const roots: CauseNode[] = [];
  for (const node of nodes.values()) {
    const causeId = node.message.event?.causationId;
    const cause = causeId ? nodes.get(causeId) : undefined;
    if (cause) {
      cause.results.push(node);
    } else {
      node.hasLostCause = roots.length > 0 || Boolean(causeId);
      roots.push(node);
    }
  }
  return roots;
}

function sortByTime(messages: KafkaMessage[]): KafkaMessage[] {
  return messages.toSorted(
    (first, second) =>
      Date.parse(first.receivedAt) - Date.parse(second.receivedAt) ||
      first.position - second.position,
  );
}
