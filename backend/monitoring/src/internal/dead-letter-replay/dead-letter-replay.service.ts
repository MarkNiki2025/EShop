import { KAFKA_CLIENT, type KafkaClient } from "@eshop/shared/kafka";
import {
  Inject,
  Injectable,
  type OnApplicationShutdown,
  type OnModuleInit,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { DeadLetter } from "@/generated/prisma/client.js";

const DELIVERY_TIMEOUT_MS = 10_000;

type OriginalMessage = Pick<DeadLetter, "topic" | "key" | "value">;

@Injectable()
export class DeadLetterReplayService
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly producer: ReturnType<KafkaClient["producer"]>;

  constructor(@Inject(KAFKA_CLIENT) kafka: KafkaClient) {
    this.producer = kafka.producer({
      "message.timeout.ms": DELIVERY_TIMEOUT_MS,
      kafkaJS: { allowAutoTopicCreation: false, idempotent: true },
    });
  }

  async onModuleInit(): Promise<void> {
    await this.producer.connect();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.producer.disconnect();
  }

  async publishOriginals(messages: OriginalMessage[]): Promise<void> {
    const messagesByTopic = Map.groupBy(messages, ({ topic }) => topic);
    try {
      await this.producer.sendBatch({
        topicMessages: [...messagesByTopic].map(([topic, originals]) => ({
          topic,
          messages: originals.map(({ key, value }) => ({
            key: key && Buffer.from(key),
            value: value && Buffer.from(value),
          })),
        })),
      });
    } catch (error) {
      throw new ServiceUnavailableException("Kafka did not accept messages", {
        cause: error,
      });
    }
  }
}
