import {
  type EventHandling,
  eventHandlingSchema,
  type KafkaMessage,
  type LogLine,
  serviceNameSchema,
} from "@eshop/shared/contracts";
import { z } from "zod";
import type { LogRangeQuery } from "@/internal/loki/loki.service.js";

const MINUTE_MS = 60_000;
const LONGEST_RANGE_MS = 30 * 24 * 60 * MINUTE_MS;

const levelNames: Record<number, LogLine["level"]> = {
  10: "trace",
  20: "debug",
  30: "info",
  40: "warn",
  50: "error",
  60: "fatal",
};

const recordSchema = z.object({
  time: z.number(),
  level: z.number(),
  service: serviceNameSchema,
  msg: z.string().default(""),
  eventId: eventHandlingSchema.shape.eventId.optional(),
  eventType: z.string().optional(),
  outcome: eventHandlingSchema.shape.outcome.optional(),
  attempt: eventHandlingSchema.shape.attempt.optional(),
  err: z.object({ message: z.string() }).optional(),
  req: z.object({ method: z.string(), url: z.string() }).optional(),
  res: z.object({ statusCode: z.number() }).optional(),
});

export type OrderLogRecord = z.infer<typeof recordSchema>;

interface OrderLogsRequest {
  orderId: string;
  messages: KafkaMessage[];
  now: number;
}

export function buildOrderLogsQuery({
  orderId,
  messages,
  now,
}: OrderLogsRequest): LogRangeQuery {
  const correlationIds = new Set(
    messages.flatMap(({ event }) => event?.correlationId ?? []),
  );
  const anyCorrelationId = quoteAlternatives([...correlationIds]);
  const anyId = quoteAlternatives([...correlationIds, orderId]);
  const startMs =
    Math.min(...messages.map(({ receivedAt }) => Date.parse(receivedAt))) -
    MINUTE_MS;
  return {
    query: [
      '{app="eshop"}',
      `|~ ${anyId}`,
      '| json correlationId="correlationId", orderId="orderId"',
      `| correlationId=~${anyCorrelationId} or orderId=${JSON.stringify(orderId)}`,
    ].join(" "),
    startMs,
    endMs: Math.min(now, startMs + LONGEST_RANGE_MS),
  };
}

export function parseOrderLogRecord(line: string): OrderLogRecord | null {
  try {
    return recordSchema.parse(JSON.parse(line));
  } catch {
    return null;
  }
}

export function toLogLine(record: OrderLogRecord): LogLine {
  return {
    loggedAt: new Date(record.time).toISOString(),
    level: levelNames[record.level] ?? "info",
    service: record.service,
    message: describeRecord(record),
  };
}

export function listEventHandlings(records: OrderLogRecord[]): EventHandling[] {
  return records.flatMap(({ eventId, outcome, attempt, err, service, time }) =>
    eventId && outcome && attempt
      ? {
          eventId,
          service,
          outcome,
          attempt,
          error: err?.message || null,
          handledAt: new Date(time).toISOString(),
        }
      : [],
  );
}

function describeRecord({
  msg,
  eventType,
  err,
  req,
  res,
}: OrderLogRecord): string {
  const request = req && res && `${req.method} ${req.url} ${res.statusCode}`;
  return [msg, eventType, request, err?.message].filter(Boolean).join(": ");
}

function quoteAlternatives(values: string[]): string {
  const escaped = values.map((value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  return JSON.stringify(escaped.join("|"));
}
