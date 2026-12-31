import { type DynamicModule, Module, type Type } from "@nestjs/common";
import { DiscoveryModule } from "@nestjs/core";
import {
  KafkaClientModule,
  type KafkaClientOptions,
} from "@/kafka/client/kafka-client.module.js";
import { DeadLetterPublisher } from "@/kafka/consumer/dead-letter.publisher.js";
import {
  CONSUMER_GROUP,
  EVENT_DATABASE,
  EventConsumer,
} from "@/kafka/consumer/event-consumer.js";
import type { EventDatabase } from "@/kafka/consumer/processed-events.js";
import { EventPublisher } from "@/kafka/publisher/event-publisher.js";

interface KafkaOptions extends KafkaClientOptions {
  database: Type<EventDatabase>;
}

@Module({})
export class KafkaModule {
  static forRoot({ service, brokers, database }: KafkaOptions): DynamicModule {
    return {
      module: KafkaModule,
      global: true,
      imports: [
        DiscoveryModule,
        KafkaClientModule.forRoot({ service, brokers }),
      ],
      providers: [
        { provide: CONSUMER_GROUP, useValue: service },
        { provide: EVENT_DATABASE, useExisting: database },
        DeadLetterPublisher,
        EventConsumer,
        EventPublisher,
      ],
      exports: [EventPublisher],
    };
  }
}
