import {
  Inject,
  Injectable,
  type OnApplicationShutdown,
  type OnModuleInit,
} from "@nestjs/common";
import { KAFKA_CLIENT, type KafkaClient } from "@/kafka/client/kafka-client.js";
import { getDeadLetterTopic } from "./dead-letter-topic.js";

export interface DeadLetter {
  topic: string;
  partition: number;
  offset: string;
  key: Buffer | null;
  value: Buffer | null;
  consumerGroup: string;
  error: string;
  attempts: number;
}

@Injectable()
export class DeadLetterPublisher
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly producer: ReturnType<KafkaClient["producer"]>;

  constructor(@Inject(KAFKA_CLIENT) kafka: KafkaClient) {
    this.producer = kafka.producer({
      kafkaJS: { allowAutoTopicCreation: false, idempotent: true },
    });
  }

  async onModuleInit(): Promise<void> {
    await this.producer.connect();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.producer.disconnect();
  }

  async publish({ key, value, ...origin }: DeadLetter): Promise<void> {
    await this.producer.send({
      topic: getDeadLetterTopic(origin.topic),
      messages: [
        {
          key,
          value,
          headers: {
            "original-topic": origin.topic,
            "original-partition": String(origin.partition),
            "original-offset": origin.offset,
            "consumer-group": origin.consumerGroup,
            error: origin.error,
            attempts: String(origin.attempts),
            "failed-at": new Date().toISOString(),
          },
        },
      ],
    });
  }
}
