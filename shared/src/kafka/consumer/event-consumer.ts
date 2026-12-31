import { setTimeout } from "node:timers/promises";
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { DiscoveryService, MetadataScanner, Reflector } from "@nestjs/core";
import {
  type AppEvent,
  type EventType,
  eventTopics,
} from "@/contracts/events.js";
import { KAFKA_CLIENT, type KafkaClient } from "@/kafka/client/kafka-client.js";
import { runWithEvent } from "@/kafka/event/event-context.js";
import { parseMessage } from "@/kafka/event/parse-event.js";
import { commitThenRunActions } from "./after-commit.js";
import {
  countDeadLetter,
  countMessageRetry,
  recordMessageDuration,
} from "./consumer-metrics.js";
import { shouldDeadLetter } from "./dead-letter.decision.js";
import { DeadLetterPublisher } from "./dead-letter.publisher.js";
import { EventHandlerMetadata } from "./on-event.decorator.js";
import {
  type EventDatabase,
  markAsProcessed,
  type SqlTransaction,
} from "./processed-events.js";
import { findRetryDelay, LONGEST_RETRY_DELAY_MS } from "./retry-delay.js";

export const CONSUMER_GROUP = Symbol("CONSUMER_GROUP");
export const EVENT_DATABASE = Symbol("EVENT_DATABASE");

const PARALLEL_PARTITIONS = 3;

interface Delivery {
  topic: string;
  partition: number;
  message: { offset: string; key?: Buffer | null; value: Buffer | null };
}

type EventHandler = (
  event: AppEvent,
  transaction: SqlTransaction,
) => Promise<void>;

@Injectable()
export class EventConsumer implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EventConsumer.name);
  private readonly handlers = new Map<EventType, EventHandler>();
  private readonly failedAttempts = new Map<string, number>();
  private readonly shutdown = new AbortController();
  private consumer: ReturnType<KafkaClient["consumer"]> | undefined;

  constructor(
    @Inject(KAFKA_CLIENT) private readonly kafka: KafkaClient,
    @Inject(CONSUMER_GROUP) private readonly groupId: string,
    @Inject(EVENT_DATABASE) private readonly database: EventDatabase,
    private readonly deadLetters: DeadLetterPublisher,
    private readonly discovery: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
    private readonly reflector: Reflector,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.collectHandlers();
    if (this.handlers.size === 0) return;

    const consumer = this.kafka.consumer({
      kafkaJS: {
        groupId: this.groupId,
        fromBeginning: true,
        autoCommit: false,
        allowAutoTopicCreation: false,
      },
    });
    this.consumer = consumer;
    await consumer.connect();
    await consumer.subscribe({ topics: this.getTopics() });
    await consumer.run({
      partitionsConsumedConcurrently: PARALLEL_PARTITIONS,
      eachMessage: async ({ topic, partition, message }) => {
        const messageId = `${topic}:${partition}:${message.offset}`;
        try {
          await this.handleMessage({ topic, partition, message });
        } catch (error) {
          await runWithMessageEvent(message.value, () =>
            this.retryOrDeadLetter({ topic, partition, message }, error),
          );
        }
        this.failedAttempts.delete(messageId);
        await consumer.commitOffsets([
          {
            topic,
            partition,
            offset: (BigInt(message.offset) + 1n).toString(),
          },
        ]);
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    this.shutdown.abort();
    await this.consumer?.disconnect();
  }

  private async retryOrDeadLetter(
    delivery: Delivery,
    error: unknown,
  ): Promise<void> {
    const { topic, partition, message } = delivery;
    const messageId = `${topic}:${partition}:${message.offset}`;
    const attempts = this.countFailedAttempt(messageId);
    const failure = { error, attempts, database: this.database };

    if (this.shutdown.signal.aborted || !(await shouldDeadLetter(failure))) {
      countMessageRetry({ consumerGroup: this.groupId, topic });
      await this.waitBeforeRetry(messageId, error);
      throw error;
    }

    try {
      await this.sendToDeadLetters(delivery, { error, attempts });
    } catch (publishError) {
      await this.waitBeforeRetry(messageId, publishError);
      throw publishError;
    }
  }

  private async sendToDeadLetters(
    { topic, partition, message }: Delivery,
    { error, attempts }: { error: unknown; attempts: number },
  ): Promise<void> {
    await this.deadLetters.publish({
      topic,
      partition,
      offset: message.offset,
      key: message.key ?? null,
      value: message.value,
      consumerGroup: this.groupId,
      error: error instanceof Error ? error.message : String(error),
      attempts,
    });
    countDeadLetter({ consumerGroup: this.groupId, topic });
    this.logger.error(
      {
        err: error,
        topic,
        partition,
        offset: message.offset,
        outcome: "dead-letter",
        attempt: attempts,
      },
      "Message moved to the dead letter queue",
    );
  }

  private async waitBeforeRetry(
    messageId: string,
    error: unknown,
  ): Promise<void> {
    const attempt = this.failedAttempts.get(messageId) ?? 1;
    const delayMs = findRetryDelay(attempt) ?? LONGEST_RETRY_DELAY_MS;
    this.logger.error(
      { err: error, messageId, outcome: "retry", attempt, delayMs },
      "Message will be tried again",
    );
    await setTimeout(delayMs, undefined, { signal: this.shutdown.signal });
  }

  private countFailedAttempt(messageId: string): number {
    const attempt = (this.failedAttempts.get(messageId) ?? 0) + 1;
    this.failedAttempts.set(messageId, attempt);
    return attempt;
  }

  private getTopics(): string[] {
    const types = [...this.handlers.keys()];
    return [...new Set(types.map((type) => eventTopics[type]))];
  }

  private async handleMessage({
    topic,
    partition,
    message,
  }: Delivery): Promise<void> {
    const event = parseMessage(message.value);
    const handler = this.handlers.get(event.type);
    if (!handler) return;

    const messageId = `${topic}:${partition}:${message.offset}`;
    const attempt = (this.failedAttempts.get(messageId) ?? 0) + 1;
    const measurement = {
      consumerGroup: this.groupId,
      topic,
      startedAt: performance.now(),
    };
    await runWithEvent(event, async () => {
      try {
        const isNew = await commitThenRunActions(() =>
          this.database.$transaction(async (transaction) => {
            if (!(await markAsProcessed(transaction, event.id))) return false;
            await handler(event, transaction);
            return true;
          }),
        );
        const outcome = isNew ? "processed" : "duplicate";
        recordMessageDuration({ ...measurement, outcome });
        this.logger.log(
          { outcome, attempt },
          isNew ? "Event processed" : "Duplicate event skipped",
        );
      } catch (error) {
        recordMessageDuration({ ...measurement, outcome: "failed" });
        throw error;
      }
    });
  }

  private collectHandlers(): void {
    for (const { instance } of this.discovery.getProviders()) {
      if (!instance || typeof instance !== "object") continue;
      const prototype = Object.getPrototypeOf(instance);
      if (!prototype) continue;

      for (const name of this.metadataScanner.getAllMethodNames(prototype)) {
        const method = prototype[name];
        const type = this.reflector.get(EventHandlerMetadata, method);
        if (!type) continue;
        if (this.handlers.has(type)) {
          throw new Error(`Event "${type}" has more than one handler`);
        }
        this.handlers.set(type, method.bind(instance));
      }
    }
  }
}

function runWithMessageEvent<Result>(
  value: Buffer | null,
  action: () => Promise<Result>,
): Promise<Result> {
  const event = parseMessageOrNull(value);
  return event ? runWithEvent(event, action) : action();
}

function parseMessageOrNull(value: Buffer | null): AppEvent | null {
  try {
    return parseMessage(value);
  } catch {
    return null;
  }
}
