import { describe, expect, it } from "vitest";
import type { DeliveryChaosService } from "@/kafka/chaos/delivery-chaos.service.js";
import type { OutboxDatabase } from "@/kafka/outbox/outbox.database.js";
import { OutboxPublisher } from "@/kafka/outbox/outbox.publisher.js";
import type { EventPublisher } from "@/kafka/publisher/event-publisher.js";

const rows = [
  { position: 1n, key: "first", event: {} },
  { position: 2n, key: "second", event: {} },
  { position: 3n, key: "third", event: {} },
];

const calm = { shouldPostpone: () => false, shouldDuplicate: () => false };

function createPublisher(
  failingKey?: string,
  onPublish?: () => void,
  chaos = calm as Pick<
    DeliveryChaosService,
    "shouldPostpone" | "shouldDuplicate"
  >,
) {
  const steps: string[] = [];
  const database: OutboxDatabase = {
    outboxEvent: {
      findMany: async () => rows,
      update: async ({ where }) => {
        steps.push(`marked ${where.position}`);
      },
    },
  };
  const kafka = {
    publish: async (key: string) => {
      if (key === failingKey) throw new Error("Kafka is down");
      steps.push(`published ${key}`);
      onPublish?.();
    },
  };
  const publisher = new OutboxPublisher(
    database,
    kafka as unknown as EventPublisher,
    chaos as DeliveryChaosService,
  );
  return { publisher, steps };
}

describe("OutboxPublisher", () => {
  it("publishes each row before marking it as sent", async () => {
    const { publisher, steps } = createPublisher();
    await publisher.publishPending();
    expect(steps).toEqual([
      "published first",
      "marked 1",
      "published second",
      "marked 2",
      "published third",
      "marked 3",
    ]);
  });

  it("keeps the failed row and all later rows unsent", async () => {
    const { publisher, steps } = createPublisher("second");
    await expect(publisher.publishPending()).rejects.toThrow("Kafka is down");
    expect(steps).toEqual(["published first", "marked 1"]);
  });

  it("publishes a duplicate before marking the row as sent", async () => {
    const chaos = { ...calm, shouldDuplicate: () => true };
    const { publisher, steps } = createPublisher("second", undefined, chaos);
    await expect(publisher.publishPending()).rejects.toThrow("Kafka is down");
    expect(steps).toEqual(["published first", "published first", "marked 1"]);
  });

  it("lets later rows overtake a postponed row without losing it", async () => {
    const chaos = { ...calm, shouldPostpone: (row: bigint) => row === 1n };
    const { publisher, steps } = createPublisher(undefined, undefined, chaos);
    await publisher.publishPending();
    expect(steps).toEqual([
      "published second",
      "marked 2",
      "published third",
      "marked 3",
    ]);
  });

  it("stops after the current message when the service shuts down", async () => {
    let stop = () => {};
    const { publisher, steps } = createPublisher(undefined, () => stop());
    stop = () => void publisher.onModuleDestroy();
    await publisher.publishPending();
    expect(steps).toEqual(["published first", "marked 1"]);
  });
});
