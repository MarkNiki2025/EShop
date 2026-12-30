import { BrokenMessageError } from "@/kafka/event/broken-message.error.js";
import type { EventDatabase } from "./processed-events.js";
import { findRetryDelay } from "./retry-delay.js";

interface Failure {
  error: unknown;
  attempts: number;
  database: EventDatabase;
}

export async function shouldDeadLetter({
  error,
  attempts,
  database,
}: Failure): Promise<boolean> {
  if (error instanceof BrokenMessageError) return true;
  if (findRetryDelay(attempts) !== undefined) return false;
  return isDatabaseAlive(database);
}

async function isDatabaseAlive(database: EventDatabase): Promise<boolean> {
  try {
    await database.$transaction((transaction) =>
      Promise.resolve(transaction.$executeRaw`SELECT 1`),
    );
    return true;
  } catch {
    return false;
  }
}
