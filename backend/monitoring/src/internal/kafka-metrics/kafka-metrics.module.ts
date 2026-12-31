import { Module } from "@nestjs/common";
import { KafkaOffsetsModule } from "@/internal/kafka-offsets/kafka-offsets.module.js";
import { KafkaMetricsService } from "./kafka-metrics.service.js";

@Module({
  imports: [KafkaOffsetsModule],
  providers: [KafkaMetricsService],
})
export class KafkaMetricsModule {}
