import { Module } from "@nestjs/common";
import { KafkaMessagesService } from "./kafka-messages.service.js";

@Module({
  providers: [KafkaMessagesService],
  exports: [KafkaMessagesService],
})
export class KafkaMessagesModule {}
