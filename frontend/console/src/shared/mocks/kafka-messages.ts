import {
  type EventEnvelope,
  type EventType,
  eventProducers,
  eventTopics,
  type KafkaMessage,
  type KafkaMessageFilters,
  type KafkaMessagesPage,
} from "@eshop/shared/contracts";
import { createMockId } from "@/shared/mocks/mock-id";

const PAGE_LENGTH = 50;
const PARTITION_COUNT = 6;
const EARLIER_ORDER_COUNT = 80;
const EARLIER_STEP_MS = 4_000;
const NEW_MESSAGE_INTERVAL_MS = 700;
const DUPLICATE_EVERY = 9;
const BROKEN_EVERY = 31;

const PAID_ORDER: EventType[] = [
  "CreateOrder",
  "OrderCreated",
  "StockReserved",
  "PaymentRequested",
  "PaymentLinkCreated",
  "PaymentSucceeded",
  "OrderConfirmed",
];
const SOLD_OUT_ORDER: EventType[] = [
  "CreateOrder",
  "OrderCreated",
  "StockReservationFailed",
  "OrderCancelled",
];

const CAUSES: Partial<Record<EventType, EventType>> = {
  OrderCreated: "CreateOrder",
  StockReserved: "OrderCreated",
  StockReservationFailed: "OrderCreated",
  PaymentRequested: "StockReserved",
  PaymentLinkCreated: "PaymentRequested",
  PaymentSucceeded: "PaymentRequested",
  OrderConfirmed: "PaymentSucceeded",
  OrderCancelled: "StockReservationFailed",
};

type MessageListener = (message: KafkaMessage) => void;
type MessageDraft = Pick<
  KafkaMessage,
  "topic" | "key" | "event" | "rawValue" | "service" | "isDuplicate" | "error"
>;
type PageRequest = { before?: number; after?: number };

const messages: KafkaMessage[] = [];
const nextOffsets = new Map<string, number>();
const listeners = new Set<MessageListener>();
const plannedDrafts: MessageDraft[] = [];
let orderCount = 0;
let isStarted = false;

export function getMockMessages(
  filters: KafkaMessageFilters,
  { before, after }: PageRequest,
): KafkaMessagesPage {
  startMockMessages();
  const matching = messages.filter((message) => matchesMock(message, filters));

  if (after !== undefined) {
    const newer = matching.filter(({ position }) => position > after);
    return {
      messages: newer.slice(0, PAGE_LENGTH).reverse(),
      hasMore: newer.length > PAGE_LENGTH,
    };
  }

  const older = matching.filter(
    ({ position }) => before === undefined || position < before,
  );
  return {
    messages: older.slice(-PAGE_LENGTH).reverse(),
    hasMore: older.length > PAGE_LENGTH,
  };
}

export function groupMockMessagesByOrder(): Map<string, KafkaMessage[]> {
  startMockMessages();
  return Map.groupBy(
    messages.filter(({ key }) => key !== null),
    ({ key }) => String(key),
  );
}

export function streamMockMessages(
  filters: KafkaMessageFilters,
  send: MessageListener,
): () => void {
  startMockMessages();
  const listener: MessageListener = (message) => {
    if (matchesMock(message, filters)) {
      send(message);
    }
  };
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function startMockMessages(): void {
  if (isStarted) {
    return;
  }

  isStarted = true;
  const earlierDrafts = Array.from({ length: EARLIER_ORDER_COUNT }, () =>
    planOrder(),
  ).flat();
  earlierDrafts.forEach((draft, index) => {
    const age = (earlierDrafts.length - index) * EARLIER_STEP_MS;
    saveMessage(draft, new Date(Date.now() - age));
  });
  setInterval(publishNextMessage, NEW_MESSAGE_INTERVAL_MS);
}

function publishNextMessage(): void {
  if (plannedDrafts.length === 0) {
    plannedDrafts.push(...planOrder());
  }

  const draft = plannedDrafts.shift();
  if (draft) {
    const message = saveMessage(draft, new Date());
    for (const listener of listeners) {
      listener(message);
    }
  }
}

function saveMessage(draft: MessageDraft, receivedAt: Date): KafkaMessage {
  const partition = choosePartition(draft.key);
  const location = `${draft.topic}/${partition}`;
  const offset = nextOffsets.get(location) ?? 0;
  nextOffsets.set(location, offset + 1);

  const message: KafkaMessage = {
    ...draft,
    event: draft.event && {
      ...draft.event,
      occurredAt: receivedAt.toISOString(),
    },
    position: messages.length + 1,
    partition,
    offset: String(offset),
    receivedAt: receivedAt.toISOString(),
  };
  messages.push(message);
  return message;
}

function choosePartition(key: string | null): number {
  return key ? Number.parseInt(key.slice(0, 8), 16) % PARTITION_COUNT : 0;
}

function planOrder(): MessageDraft[] {
  orderCount += 1;
  const orderId = createMockId();
  const correlationId = createMockId();
  const types = orderCount % 5 === 0 ? SOLD_OUT_ORDER : PAID_ORDER;

  const drafts: MessageDraft[] = [];
  const eventIds = new Map<EventType, string>();
  for (const type of types) {
    const cause = CAUSES[type];
    const event: EventEnvelope = {
      id: createMockId(),
      type,
      version: 1,
      occurredAt: new Date().toISOString(),
      correlationId,
      causationId: (cause && eventIds.get(cause)) ?? null,
      payload: { orderId },
    };
    drafts.push(toDraft(event, type));
    eventIds.set(type, event.id);
  }

  const [firstDraft, secondDraft, ...laterDrafts] = drafts;
  if (firstDraft && secondDraft && orderCount % DUPLICATE_EVERY === 0) {
    return [
      firstDraft,
      secondDraft,
      { ...secondDraft, isDuplicate: true },
      ...laterDrafts,
    ];
  }
  return orderCount % BROKEN_EVERY === 0
    ? [...drafts, brokenDraft(orderId)]
    : drafts;
}

function toDraft(event: EventEnvelope, type: EventType): MessageDraft {
  return {
    topic: eventTopics[type],
    key: String(event.payload.orderId),
    event,
    rawValue: null,
    service: eventProducers[type],
    isDuplicate: false,
    error: null,
  };
}

function brokenDraft(orderId: string): MessageDraft {
  return {
    topic: "orders.events",
    key: orderId,
    event: null,
    rawValue: '{"type":"OrderCreated",',
    service: null,
    isDuplicate: false,
    error: "Некоректний JSON",
  };
}

function matchesMock(
  { event, service, error }: KafkaMessage,
  filters: KafkaMessageFilters,
): boolean {
  return (
    (!filters.service || service === filters.service) &&
    (!filters.type || event?.type === filters.type) &&
    (!filters.correlationId ||
      Boolean(event?.correlationId.startsWith(filters.correlationId))) &&
    (!filters.errorsOnly || error !== null)
  );
}
