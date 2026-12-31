import {
  type EventEnvelope,
  type EventType,
  eventProducers,
  eventTopics,
  type KafkaMessage,
} from "@eshop/shared/contracts";
import { createMockId } from "@/shared/mocks/mock-id";

const PARTITION_COUNT = 6;
const EARLIER_ORDER_COUNT = 80;
const EARLIER_STEP_MS = 4_000;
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

type MessageDraft = Pick<
  KafkaMessage,
  "topic" | "key" | "event" | "rawValue" | "service" | "isDuplicate" | "error"
>;

const messages: KafkaMessage[] = [];
const nextOffsets = new Map<string, number>();
let orderCount = 0;
let areCreated = false;

export function groupMockMessagesByOrder(): Map<string, KafkaMessage[]> {
  createEarlierMessages();
  return Map.groupBy(
    messages.filter(({ key }) => key !== null),
    ({ key }) => String(key),
  );
}

function createEarlierMessages(): void {
  if (areCreated) {
    return;
  }

  areCreated = true;
  const earlierDrafts = Array.from({ length: EARLIER_ORDER_COUNT }, () =>
    planOrder(),
  ).flat();
  earlierDrafts.forEach((draft, index) => {
    const age = (earlierDrafts.length - index) * EARLIER_STEP_MS;
    saveMessage(draft, new Date(Date.now() - age));
  });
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
