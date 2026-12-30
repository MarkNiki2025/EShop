import type {
  DeadLetter,
  DeadLettersPage,
  KafkaMessage,
} from "@eshop/shared/contracts";
import { groupMockMessagesByOrder } from "@/shared/mocks/kafka-messages";

const PAGE_LENGTH = 20;
const FAILED_ORDER_COUNT = 36;
const BROKEN_EVERY = 8;
const MAX_ATTEMPTS = 5;
const FAILED_AFTER_MS = 31_000;

let deadLetters: DeadLetter[] | undefined;

export function getMockDeadLetters(before?: number): DeadLettersPage {
  const older = loadDeadLetters()
    .filter(({ position }) => before === undefined || position < before)
    .sort((first, second) => second.position - first.position);

  return {
    deadLetters: older.slice(0, PAGE_LENGTH),
    hasMore: older.length > PAGE_LENGTH,
  };
}

export function replayMockDeadLetters(positions: number[]): void {
  const replayed = changeStatus(positions, "replayed");
  for (const deadLetter of replayed) {
    if (deadLetter.rawValue !== null) {
      addFailedAgain(deadLetter);
    }
  }
}

export function discardMockDeadLetters(positions: number[]): void {
  changeStatus(positions, "discarded");
}

function changeStatus(
  positions: number[],
  status: DeadLetter["status"],
): DeadLetter[] {
  const selected = loadDeadLetters().filter(
    (deadLetter) =>
      deadLetter.status === "pending" &&
      positions.includes(deadLetter.position),
  );
  for (const deadLetter of selected) {
    deadLetter.status = status;
  }
  return selected;
}

function addFailedAgain(deadLetter: DeadLetter): void {
  const saved = loadDeadLetters();
  saved.push({
    ...deadLetter,
    position: saved.length + 1,
    offset: String(Number(deadLetter.offset) + 100),
    failedAt: new Date().toISOString(),
    status: "pending",
  });
}

function loadDeadLetters(): DeadLetter[] {
  deadLetters ??= [...groupMockMessagesByOrder().values()]
    .slice(0, FAILED_ORDER_COUNT)
    .flatMap((messages) =>
      messages
        .filter(({ event }) => event?.type === "OrderCreated")
        .slice(0, 1),
    )
    .map(createDeadLetter);
  return deadLetters;
}

function createDeadLetter(message: KafkaMessage, index: number): DeadLetter {
  const { topic, partition, offset, key, event, receivedAt } = message;
  const isBroken = index % BROKEN_EVERY === 0;

  return {
    position: index + 1,
    topic,
    partition,
    offset,
    key,
    event: isBroken ? null : event,
    rawValue: isBroken ? '{"type":"OrderCreated","version":1,' : null,
    consumerGroup: index % 3 === 0 ? "notifications" : "inventory",
    error: isBroken
      ? "Некоректний JSON"
      : "База даних не відповіла вчасно (timeout 5000 ms)",
    attempts: isBroken ? 1 : MAX_ATTEMPTS,
    failedAt: new Date(Date.parse(receivedAt) + FAILED_AFTER_MS).toISOString(),
    status: "pending",
  };
}
