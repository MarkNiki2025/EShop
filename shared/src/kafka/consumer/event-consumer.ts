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
import { parseEvent } from "@/kafka/event/parse-event.js";
import { commitThenRunActions } from "./after-commit.js";
import { EventHandlerMetadata } from "./on-event.decorator.js";
import {
  type EventDatabase,
  markAsProcessed,
  type SqlTransaction,
} from "./processed-events.js";

export const CONSUMER_GROUP = Symbol("CONSUMER_GROUP");
export const EVENT_DATABASE = Symbol("EVENT_DATABASE");

const RETRY_DELAY_MS = 1000;
const PARALLEL_PARTITIONS = 3;

type EventHandler = (
  event: AppEvent,
  transaction: SqlTransaction,
) => Promise<void>;

@Injectable()
export class EventConsumer implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(EventConsumer.name);
  private readonly handlers = new Map<EventType, EventHandler>();
  private consumer: ReturnType<KafkaClient["consumer"]> | undefined;

  constructor(
    @Inject(KAFKA_CLIENT) private readonly kafka: KafkaClient,
    @Inject(CONSUMER_GROUP) private readonly groupId: string,
    @Inject(EVENT_DATABASE) private readonly database: EventDatabase,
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
        try {
          await this.handleMessage(message.value);
        } catch (error) {
          this.logger.error(
            { err: error, topic, partition, offset: message.offset },
            "Message will be tried again",
          );
          await setTimeout(RETRY_DELAY_MS);
          throw error;
        }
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
    await this.consumer?.disconnect();
  }

  private getTopics(): string[] {
    const types = [...this.handlers.keys()];
    return [...new Set(types.map((type) => eventTopics[type]))];
  }

  private async handleMessage(value: Buffer | null): Promise<void> {
    const event = parseEvent(JSON.parse(value?.toString() ?? ""));
    const handler = this.handlers.get(event.type);
    if (!handler) return;

    await runWithEvent(event, async () => {
      try {
        const isNew = await commitThenRunActions(() =>
          this.database.$transaction(async (transaction) => {
            if (!(await markAsProcessed(transaction, event.id))) return false;
            await handler(event, transaction);
            return true;
          }),
        );
        this.logger.log(isNew ? "Event processed" : "Duplicate event skipped");
      } catch (error) {
        this.logger.error({ err: error }, "Event handler failed");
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
