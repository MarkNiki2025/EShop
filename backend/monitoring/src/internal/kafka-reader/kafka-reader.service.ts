import { setTimeout } from "node:timers/promises";
import { eventTopics } from "@eshop/shared/contracts";
import {
  findOriginalTopic,
  getDeadLetterTopic,
  KAFKA_CLIENT,
  type KafkaClient,
  recordMessageDuration,
} from "@eshop/shared/kafka";
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { DeadLetterMessagesService } from "@/internal/dead-letter-messages/dead-letter-messages.service.js";
import { KafkaMessagesService } from "@/internal/kafka-messages/kafka-messages.service.js";

export const READER_GROUP = "monitoring";
const MAX_BATCH_SIZE = 500;
const RETRY_DELAY_MS = 2_000;
const EVENT_TOPICS = [...new Set(Object.values(eventTopics))];

type Consumer = ReturnType<KafkaClient["consumer"]>;
type RunOptions = NonNullable<Parameters<Consumer["run"]>[0]>;
type BatchHandler = NonNullable<RunOptions["eachBatch"]>;
type Batch = Parameters<BatchHandler>[0]["batch"];
type BatchMessages = Pick<Batch, "topic" | "partition" | "messages">;

@Injectable()
export class KafkaReaderService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(KafkaReaderService.name);
  private readonly stopping = new AbortController();
  private readonly consumer: Consumer;

  constructor(
    @Inject(KAFKA_CLIENT) kafka: KafkaClient,
    private readonly messages: KafkaMessagesService,
    private readonly deadLetters: DeadLetterMessagesService,
  ) {
    this.consumer = kafka.consumer({
      "js.consumer.max.batch.size": MAX_BATCH_SIZE,
      kafkaJS: {
        groupId: READER_GROUP,
        fromBeginning: true,
        autoCommit: false,
        allowAutoTopicCreation: false,
      },
    });
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.consumer.connect();
    await this.consumer.subscribe({
      topics: [...EVENT_TOPICS, ...EVENT_TOPICS.map(getDeadLetterTopic)],
    });
    await this.consumer.run({
      partitionsConsumedConcurrently: 1,
      eachBatch: ({ batch }) => this.saveBatch(batch),
    });
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping.abort();
    await this.consumer.disconnect();
  }

  private async saveBatch({
    topic,
    partition,
    messages,
  }: Batch): Promise<void> {
    const attempt = {
      consumerGroup: READER_GROUP,
      topic,
      startedAt: performance.now(),
    };
    try {
      await this.saveMessages({ topic, partition, messages });
      await this.commitAfter({ topic, partition, messages });
      recordMessageDuration({ ...attempt, outcome: "processed" });
    } catch (error) {
      recordMessageDuration({ ...attempt, outcome: "failed" });
      this.logger.error(
        { err: error, topic, partition },
        "Messages were not saved and will be read again",
      );
      await this.pause();
      throw error;
    }
  }

  private async saveMessages({
    topic,
    partition,
    messages,
  }: BatchMessages): Promise<void> {
    const received = messages.map(
      ({ offset, key, value, timestamp, headers }) => ({
        partition,
        offset,
        key: key ? Buffer.from(key) : null,
        value,
        timestamp,
        headers,
      }),
    );
    const originalTopic = findOriginalTopic(topic);
    if (originalTopic) {
      await this.deadLetters.saveDeadLetters(originalTopic, received);
    } else {
      await this.messages.saveMessages(topic, received);
    }
  }

  private async commitAfter({
    topic,
    partition,
    messages,
  }: BatchMessages): Promise<void> {
    const last = messages.at(-1);
    if (!last) return;
    const offset = (BigInt(last.offset) + 1n).toString();
    await this.consumer.commitOffsets([{ topic, partition, offset }]);
  }

  private async pause(): Promise<void> {
    const { signal } = this.stopping;
    await setTimeout(RETRY_DELAY_MS, undefined, { signal }).catch(
      () => undefined,
    );
  }
}
