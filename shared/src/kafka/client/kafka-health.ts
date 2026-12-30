import {
  Inject,
  Injectable,
  type OnApplicationShutdown,
  type OnModuleInit,
} from "@nestjs/common";
import { KAFKA_CLIENT, type KafkaClient } from "./kafka-client.js";

@Injectable()
export class KafkaHealth implements OnModuleInit, OnApplicationShutdown {
  private readonly admin: ReturnType<KafkaClient["admin"]>;

  constructor(@Inject(KAFKA_CLIENT) kafka: KafkaClient) {
    this.admin = kafka.admin();
  }

  async onModuleInit(): Promise<void> {
    await this.admin.connect();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.admin.disconnect();
  }

  async ping(timeoutMs: number): Promise<void> {
    await this.admin.listTopics({ timeout: timeoutMs });
  }
}
