import { Module } from "@nestjs/common";
import { KafkaOffsetsService } from "./kafka-offsets.service.js";

@Module({
  providers: [KafkaOffsetsService],
  exports: [KafkaOffsetsService],
})
export class KafkaOffsetsModule {}
