import {
  type CancelReason,
  cancelReasonSchema,
  type EventType,
  type KafkaMessage,
  type OrderStatus,
  type OrderSummary,
  orderSchema,
} from "@eshop/shared/contracts";
import { z } from "zod";

const totalSchema = z.object({ total: orderSchema.shape.total });
const reasonSchema = z.object({ reason: cancelReasonSchema });

const statusesFromLast: [EventType, OrderStatus][] = [
  ["OrderCancelled", "cancelled"],
  ["OrderConfirmed", "confirmed"],
  ["PaymentLinkCreated", "payment"],
  ["StockReserved", "reserved"],
];

export function summarizeOrder(
  id: string,
  messages: [KafkaMessage, ...KafkaMessage[]],
): OrderSummary {
  const first = findMessage(messages, "CreateOrder") ?? messages[0];
  return {
    position: first.position,
    id,
    createdAt: first.event?.occurredAt ?? first.receivedAt,
    status: findStatus(messages),
    cancelReason: findCancelReason(messages),
    total: findTotal(messages),
    duplicateCount: messages.filter(({ isDuplicate }) => isDuplicate).length,
    errorCount: messages.filter(({ error }) => error !== null).length,
  };
}

function findStatus(messages: KafkaMessage[]): OrderStatus {
  const reached = statusesFromLast.find(([type]) =>
    findMessage(messages, type),
  );
  return reached?.[1] ?? "created";
}

function findCancelReason(messages: KafkaMessage[]): CancelReason | null {
  const cancelled = findMessage(messages, "OrderCancelled");
  return reasonSchema.safeParse(cancelled?.event?.payload).data?.reason ?? null;
}

function findTotal(messages: KafkaMessage[]): number | null {
  const created = findMessage(messages, "OrderCreated");
  return totalSchema.safeParse(created?.event?.payload).data?.total ?? null;
}

function findMessage(
  messages: KafkaMessage[],
  type: EventType,
): KafkaMessage | undefined {
  return messages.find(
    ({ event, error }) => event?.type === type && error === null,
  );
}
