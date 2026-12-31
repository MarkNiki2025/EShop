import type { DeadLetter } from "@eshop/shared/contracts";
import type {
  DeadLetterDecision,
  DeadLetter as DeadLetterRow,
} from "@/generated/prisma/client.js";
import {
  readMessageContent,
  toStorableText,
} from "@/internal/kafka-messages/kafka-message.domain.js";

export type QueuePlace = Pick<
  DeadLetterRow,
  "topic" | "queuePartition" | "queueOffset"
>;

export function getQueuePlace({
  topic,
  queuePartition,
  queueOffset,
}: QueuePlace): QueuePlace {
  return { topic, queuePartition, queueOffset };
}

export function toDeadLetters(
  rows: DeadLetterRow[],
  decisions: DeadLetterDecision[],
): DeadLetter[] {
  const statuses = new Map(
    decisions.map((decision) => [getPlaceId(decision), decision.status]),
  );
  return rows.map((row) => ({
    ...toMessage(row),
    status: statuses.get(getPlaceId(row)) ?? "pending",
  }));
}

export function filterByPlaces(
  rows: DeadLetterRow[],
  places: QueuePlace[],
): DeadLetterRow[] {
  const placeIds = new Set(places.map(getPlaceId));
  return rows.filter((row) => placeIds.has(getPlaceId(row)));
}

function getPlaceId({
  topic,
  queuePartition,
  queueOffset,
}: QueuePlace): string {
  return `${topic}:${queuePartition}:${queueOffset}`;
}

function toMessage(row: DeadLetterRow): Omit<DeadLetter, "status"> {
  const { event, rawValue } = readMessageContent(
    row.value && Buffer.from(row.value),
  );
  return {
    position: row.position,
    topic: row.topic,
    partition: row.partition,
    offset: row.offset.toString(),
    key: row.key && toStorableText(Buffer.from(row.key).toString()),
    event,
    rawValue,
    consumerGroup: row.consumerGroup,
    error: row.error,
    attempts: row.attempts,
    failedAt: row.failedAt.toISOString(),
  };
}
