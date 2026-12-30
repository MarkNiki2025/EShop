import type {
  EventHandling,
  EventType,
  KafkaMessage,
  LogLine,
  OrderSummariesPage,
  OrderSummary,
  OrderTrace,
  ServiceName,
} from "@eshop/shared/contracts";
import { groupMockMessagesByOrder } from "@/shared/mocks/kafka-messages";

const PAGE_LENGTH = 30;
const HANDLING_MS = 120;
const RETRIED_ORDER_SHARE = 6;
const PRICE_STEP_KOPIYKAS = 5_000;

const CONSUMERS: Partial<Record<EventType, ServiceName[]>> = {
  CreateOrder: ["orders"],
  OrderCreated: ["inventory"],
  StockReserved: ["orders"],
  StockReservationFailed: ["orders"],
  PaymentRequested: ["payments"],
  PaymentLinkCreated: ["orders"],
  PaymentSucceeded: ["orders"],
  OrderConfirmed: ["inventory", "notifications"],
  OrderCancelled: ["notifications"],
};

export function getMockOrders(before?: number): OrderSummariesPage {
  const orders = [...groupMockMessagesByOrder()]
    .map(([orderId, messages]) => summarizeOrder(orderId, messages))
    .filter(({ position }) => before === undefined || position < before)
    .sort((first, second) => second.position - first.position);

  return {
    orders: orders.slice(0, PAGE_LENGTH),
    hasMore: orders.length > PAGE_LENGTH,
  };
}

export function getMockOrderTrace(orderId: string): OrderTrace | undefined {
  const messages = groupMockMessagesByOrder().get(orderId);
  if (!messages) {
    return undefined;
  }

  const handlings = messages.flatMap((message) =>
    listHandlings(message, isRetriedOrder(orderId)),
  );
  return {
    order: summarizeOrder(orderId, messages),
    messages,
    handlings,
    logs: handlings.map(toLogLine),
  };
}

function summarizeOrder(
  orderId: string,
  messages: KafkaMessage[],
): OrderSummary {
  const [firstMessage] = messages;
  const types = new Set(messages.map(({ event }) => event?.type));
  const isCancelled = types.has("OrderCancelled");

  return {
    position: firstMessage?.position ?? 1,
    id: orderId,
    createdAt: firstMessage?.receivedAt ?? new Date().toISOString(),
    status: isCancelled ? "cancelled" : getActiveStatus(types),
    cancelReason: isCancelled ? "OUT_OF_STOCK" : null,
    total: types.has("OrderCreated")
      ? (readHexPair(orderId) + 1) * PRICE_STEP_KOPIYKAS
      : null,
    duplicateCount: messages.filter(({ isDuplicate }) => isDuplicate).length,
    errorCount: messages.filter(({ error }) => error !== null).length,
  };
}

function getActiveStatus(
  types: Set<string | undefined>,
): Exclude<OrderSummary["status"], "cancelled"> {
  if (types.has("OrderConfirmed")) {
    return "confirmed";
  }
  if (types.has("PaymentRequested")) {
    return "payment";
  }
  return types.has("StockReserved") ? "reserved" : "created";
}

function listHandlings(
  { event, isDuplicate, receivedAt }: KafkaMessage,
  isRetried: boolean,
): EventHandling[] {
  if (!event) {
    return [];
  }

  const services = CONSUMERS[event.type as EventType] ?? [];
  const isRetriedEvent =
    isRetried && !isDuplicate && event.type === "OrderCreated";
  return services.flatMap((service) => {
    const createHandling = (
      outcome: EventHandling["outcome"],
      attempt: number,
    ): EventHandling => ({
      eventId: event.id,
      service,
      outcome,
      attempt,
      error: outcome === "retry" ? "База даних не відповіла вчасно" : null,
      handledAt: new Date(
        Date.parse(receivedAt) + attempt * HANDLING_MS,
      ).toISOString(),
    });

    if (isDuplicate) {
      return [createHandling("duplicate", 1)];
    }
    return isRetriedEvent
      ? [
          createHandling("retry", 1),
          createHandling("retry", 2),
          createHandling("processed", 3),
        ]
      : [createHandling("processed", 1)];
  });
}

function toLogLine({
  service,
  outcome,
  attempt,
  error,
  handledAt,
}: EventHandling): LogLine {
  const messages: Record<EventHandling["outcome"], string> = {
    processed: "Event processed",
    duplicate: "Duplicate event skipped",
    retry: `Event failed, attempt ${attempt}: ${error}`,
    "dead-letter": `Event sent to DLQ: ${error}`,
  };
  return {
    loggedAt: handledAt,
    level: outcome === "retry" ? "warn" : "info",
    service,
    message: messages[outcome],
  };
}

function isRetriedOrder(orderId: string): boolean {
  return readHexPair(orderId) % RETRIED_ORDER_SHARE === 0;
}

function readHexPair(orderId: string): number {
  return Number.parseInt(orderId.slice(0, 2), 16);
}
