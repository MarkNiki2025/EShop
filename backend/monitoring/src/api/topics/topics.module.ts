import { Module } from "@nestjs/common";
import { KafkaOffsetsModule } from "@/internal/kafka-offsets/kafka-offsets.module.js";
import { TopicsController } from "./topics.controller.js";
import { TopicsService } from "./topics.service.js";

@Module({
  imports: [KafkaOffsetsModule],
  controllers: [TopicsController],
  providers: [TopicsService],
})
export class TopicsModule {}
