import { type DynamicModule, Module } from "@nestjs/common";
import { EventPublisher } from "@/kafka/publisher/event-publisher.js";
import { createKafkaClient, KAFKA_CLIENT } from "./kafka-client.js";
import { KafkaHealth } from "./kafka-health.js";

export interface KafkaClientOptions {
  service: string;
  brokers: string[];
}

@Module({})
export class KafkaClientModule {
  static forRoot({ service, brokers }: KafkaClientOptions): DynamicModule {
    return {
      module: KafkaClientModule,
      global: true,
      providers: [
        {
          provide: KAFKA_CLIENT,
          useFactory: () => createKafkaClient(service, brokers),
        },
        KafkaHealth,
        EventPublisher,
      ],
      exports: [KAFKA_CLIENT, KafkaHealth, EventPublisher],
    };
  }
}
