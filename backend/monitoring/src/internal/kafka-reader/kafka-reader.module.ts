import { Module } from "@nestjs/common";
import { KafkaMessagesModule } from "@/internal/kafka-messages/kafka-messages.module.js";
import { KafkaReaderService } from "./kafka-reader.service.js";

@Module({
  imports: [KafkaMessagesModule],
  providers: [KafkaReaderService],
})
export class KafkaReaderModule {}
