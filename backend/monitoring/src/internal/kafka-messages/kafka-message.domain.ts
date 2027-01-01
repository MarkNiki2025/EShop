import type { KafkaMessage } from "@eshop/shared/contracts";
import {
  type EventEnvelope,
  eventEnvelopeSchema,
  eventProducers,
  eventSchemas,
  findPayloadSchema,
  type ServiceName,
} from "@eshop/shared/contracts";
import { z } from "zod";
import type { KafkaMessage as KafkaMessageRow } from "@/generated/prisma/client.js";

const LONGEST_INDEXED_TEXT = 200;
const orderPayloadSchema = z.object({ orderId: z.uuid() });

export interface MessageContent {
  event: EventEnvelope | null;
  rawValue: string | null;
  error: string | null;
}

export interface EventDetails {
  service: ServiceName | null;
  type: string;
  eventId: string;
  correlationId: string;
  orderId: string | null;
}

export function readMessageContent(value: Buffer | null): MessageContent {
  const text = value?.toString() ?? "";
  try {
    const event = eventEnvelopeSchema.parse(JSON.parse(text));
    return { event, rawValue: null, error: findPayloadError(event) };
  } catch (error) {
    return {
      event: null,
      rawValue: toStorableText(text),
      error: describeError(error),
    };
  }
}

export function readEventDetails(event: EventEnvelope): EventDetails {
  const { id, type, correlationId, payload } = event;
  return {
    service: findProducer(type),
    type: toIndexedText(type),
    eventId: id,
    correlationId: toIndexedText(correlationId),
    orderId: readOrderId(payload),
  };
}

export function readOrderId(payload: unknown): string | null {
  const order = orderPayloadSchema.safeParse(payload);
  return order.success ? order.data.orderId : null;
}

export function toStorableText(text: string): string {
  return text.toWellFormed().replaceAll("\0", "\uFFFD");
}

function toIndexedText(text: string): string {
  return toStorableText(text.slice(0, LONGEST_INDEXED_TEXT));
}

function findPayloadError({
  type,
  version,
  payload,
}: EventEnvelope): string | null {
  const lookup = findPayloadSchema(eventSchemas, type, version);
  if (!lookup.ok) return lookup.message;
  const result = lookup.schema.safeParse(payload);
  return result.success ? null : describeError(result.error);
}

function findProducer(type: string): ServiceName | null {
  const producers: Record<string, ServiceName> = eventProducers;
  return Object.hasOwn(producers, type) ? (producers[type] ?? null) : null;
}

function describeError(error: unknown): string {
  if (error instanceof z.ZodError) return z.prettifyError(error);
  return toStorableText(String(error));
}

export function toKafkaMessage(row: KafkaMessageRow): KafkaMessage {
  return {
    position: row.position,
    topic: row.topic,
    partition: row.partition,
    offset: row.offset.toString(),
    key: row.key,
    event: row.event as KafkaMessage["event"],
    rawValue: row.rawValue,
    receivedAt: row.receivedAt.toISOString(),
    service: row.service as KafkaMessage["service"],
    isDuplicate: row.isDuplicate,
    error: row.error,
  };
}
