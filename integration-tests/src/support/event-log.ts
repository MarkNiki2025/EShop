import { randomUUID } from "node:crypto";
import {
  type AppEvent,
  type EventType,
  eventTopics,
} from "@eshop/shared/contracts";
import type { Kafka } from "./kafka.js";
import { waitUntil } from "./wait-until.js";

export interface StoredMessage {
  topic: string;
  partition: number;
  key: string | null;
  value: string;
  headers: Record<string, string>;
}

const topics = [...new Set(Object.values(eventTopics))];

export class EventLog {
  private readonly messages: StoredMessage[] = [];
  private readonly consumer: ReturnType<Kafka["consumer"]>;

  constructor(kafka: Kafka) {
    this.consumer = kafka.consumer({
      kafkaJS: {
        groupId: `integration-tests-${randomUUID()}`,
        fromBeginning: true,
      },
    });
  }

  async start(): Promise<void> {
    await this.consumer.connect();
    await this.consumer.subscribe({
      topics: topics.flatMap((topic) => [topic, `${topic}.dlq`]),
    });
    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        this.messages.push({
          topic,
          partition,
          key: message.key?.toString() ?? null,
          value: message.value?.toString() ?? "",
          headers: Object.fromEntries(
            Object.entries(message.headers ?? {}).map(([name, value]) => [
              name,
              String(value),
            ]),
          ),
        });
      },
    });
  }

  async stop(): Promise<void> {
    await this.consumer.disconnect();
  }

  readOrderEvents(orderId: string): AppEvent[] {
    return this.messages
      .filter(({ topic, key }) => key === orderId && !topic.endsWith(".dlq"))
      .flatMap(({ value }) => parseEvent(value) ?? []);
  }

  readOrderEventTypes(orderId: string): EventType[] {
    return this.readOrderEvents(orderId).map(({ type }) => type);
  }

  readDeadLetters(): StoredMessage[] {
    return this.messages.filter(({ topic }) => topic.endsWith(".dlq"));
  }

  async waitForEvent<Type extends EventType>(
    orderId: string,
    type: Type,
  ): Promise<AppEvent<Type>> {
    const event = await waitUntil(
      () => this.readOrderEvents(orderId).find((item) => item.type === type),
      { description: `${type} of order ${orderId}` },
    );
    return event as unknown as AppEvent<Type>;
  }

  async waitForDeadLetter(key: string): Promise<StoredMessage> {
    return waitUntil(
      () => this.readDeadLetters().find((message) => message.key === key),
      { description: `a dead letter with the key ${key}` },
    );
  }
}

function parseEvent(value: string): AppEvent | undefined {
  try {
    return JSON.parse(value) as AppEvent;
  } catch {
    return undefined;
  }
}
