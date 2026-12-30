import { describe, expect, it } from "vitest";
import { shouldDeadLetter } from "@/kafka/consumer/dead-letter.decision.js";
import type { EventDatabase } from "@/kafka/consumer/processed-events.js";
import { BrokenMessageError } from "@/kafka/event/broken-message.error.js";

const aliveDatabase: EventDatabase = {
  $transaction: (action) => action({ $executeRaw: async () => 1 }),
};
const deadDatabase: EventDatabase = {
  $transaction: async () => {
    throw new Error("connection refused");
  },
};

const failure = (error: Error, attempts: number, database: EventDatabase) =>
  shouldDeadLetter({ error, attempts, database });

describe("shouldDeadLetter", () => {
  it("gives up on a broken message at once", async () => {
    const error = new BrokenMessageError("not JSON");
    expect(await failure(error, 1, deadDatabase)).toBe(true);
  });

  it("keeps a message while retries are left", async () => {
    expect(await failure(new Error("boom"), 5, aliveDatabase)).toBe(false);
  });

  it("gives up when retries are used up and the database answers", async () => {
    expect(await failure(new Error("boom"), 6, aliveDatabase)).toBe(true);
  });

  it("never gives up while the database does not answer", async () => {
    expect(await failure(new Error("boom"), 100, deadDatabase)).toBe(false);
  });
});
