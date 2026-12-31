import { Module } from "@nestjs/common";
import { DeadLetterMessagesModule } from "@/internal/dead-letter-messages/dead-letter-messages.module.js";
import { KafkaMessagesModule } from "@/internal/kafka-messages/kafka-messages.module.js";
import { KafkaReaderService } from "./kafka-reader.service.js";

@Module({
  imports: [KafkaMessagesModule, DeadLetterMessagesModule],
  providers: [KafkaReaderService],
})
export class KafkaReaderModule {}
