import type { EventPublisher } from "@eshop/shared/kafka";
import { describe, expect, it } from "vitest";
import type { PrismaService } from "@/infra/prisma/prisma.service.js";
import { OutboxPublisher } from "@/outbox/outbox.publisher.js";

const rows = [
  { position: 1n, key: "a", event: { id: "first" } },
  { position: 2n, key: "b", event: { id: "second" } },
];

function createPublisher(failingKey?: string) {
  const steps: string[] = [];
  const prisma = {
    outboxEvent: {
      findMany: async () => rows,
      update: async ({ where }: { where: { position: bigint } }) => {
        steps.push(`marked ${where.position}`);
      },
    },
  };
  const kafka = {
    publish: async (key: string) => {
      if (key === failingKey) throw new Error("Kafka is down");
      steps.push(`published ${key}`);
    },
  };
  const publisher = new OutboxPublisher(
    prisma as unknown as PrismaService,
    kafka as unknown as EventPublisher,
  );
  return { publisher, steps };
}

describe("OutboxPublisher", () => {
  it("publishes each row before marking it as sent", async () => {
    const { publisher, steps } = createPublisher();
    await publisher.publishPending();
    expect(steps).toEqual([
      "published a",
      "marked 1",
      "published b",
      "marked 2",
    ]);
  });

  it("stops at the first failure so the order is kept", async () => {
    const { publisher, steps } = createPublisher("a");
    await expect(publisher.publishPending()).rejects.toThrow("Kafka is down");
    expect(steps).toEqual([]);
  });
});
