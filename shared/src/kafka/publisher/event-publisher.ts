import {
  Inject,
  Injectable,
  type OnApplicationShutdown,
  type OnModuleInit,
} from "@nestjs/common";
import { type AppEvent, eventTopics } from "@/contracts/events.js";
import { KAFKA_CLIENT, type KafkaClient } from "@/kafka/client/kafka-client.js";
import { parseEvent } from "@/kafka/event/parse-event.js";

@Injectable()
export class EventPublisher implements OnModuleInit, OnApplicationShutdown {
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

  async publish(key: string, event: AppEvent): Promise<void> {
    const validEvent = parseEvent(event);
    await this.producer.send({
      topic: eventTopics[validEvent.type],
      messages: [{ key, value: JSON.stringify(validEvent) }],
    });
  }
}
