import { type DynamicModule, Module, type Type } from "@nestjs/common";
import { DiscoveryModule } from "@nestjs/core";
import {
  createKafkaClient,
  KAFKA_CLIENT,
} from "@/kafka/client/kafka-client.js";
import { KafkaHealth } from "@/kafka/client/kafka-health.js";
import { DeadLetterPublisher } from "@/kafka/consumer/dead-letter.publisher.js";
import {
  CONSUMER_GROUP,
  EVENT_DATABASE,
  EventConsumer,
} from "@/kafka/consumer/event-consumer.js";
import type { EventDatabase } from "@/kafka/consumer/processed-events.js";
import { EventPublisher } from "@/kafka/publisher/event-publisher.js";

interface KafkaOptions {
  service: string;
  brokers: string[];
  database: Type<EventDatabase>;
}

@Module({})
export class KafkaModule {
  static forRoot({ service, brokers, database }: KafkaOptions): DynamicModule {
    return {
      module: KafkaModule,
      global: true,
      imports: [DiscoveryModule],
      providers: [
        {
          provide: KAFKA_CLIENT,
          useFactory: () => createKafkaClient(service, brokers),
        },
        { provide: CONSUMER_GROUP, useValue: service },
        { provide: EVENT_DATABASE, useExisting: database },
        DeadLetterPublisher,
        EventConsumer,
        EventPublisher,
        KafkaHealth,
      ],
      exports: [EventPublisher, KafkaHealth],
    };
  }
}
