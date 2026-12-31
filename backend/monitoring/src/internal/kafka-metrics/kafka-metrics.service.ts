import { metricsRegistry } from "@eshop/shared/backend-infra";
import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from "@nestjs/common";
import { Gauge } from "@prometheus-io/client";
import { exhaustMap, type Subscription, timer } from "rxjs";
import {
  countMessages,
  type PartitionEnd,
  sumGroupLag,
  type TopicLag,
} from "@/internal/kafka-offsets/kafka-offsets.domain.js";
import { KafkaOffsetsService } from "@/internal/kafka-offsets/kafka-offsets.service.js";

const UPDATE_INTERVAL_MS = 10_000;

const groupLag = new Gauge({
  name: "kafka_consumer_group_lag",
  help: "Messages of the topic that the consumer group has not processed yet",
  labelNames: ["consumer_group", "topic"],
  registers: [metricsRegistry],
});

const topicMessages = new Gauge({
  name: "kafka_topic_messages",
  help: "Messages stored in the topic",
  labelNames: ["topic"],
  registers: [metricsRegistry],
});

const deadLetterQueueSize = new Gauge({
  name: "kafka_dead_letter_queue_size",
  help: "Messages stored in the dead letter queue of the topic",
  labelNames: ["topic"],
  registers: [metricsRegistry],
});

@Injectable()
export class KafkaMetricsService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(KafkaMetricsService.name);
  private updates: Subscription | undefined;

  constructor(private readonly offsets: KafkaOffsetsService) {}

  onApplicationBootstrap(): void {
    this.updates = timer(0, UPDATE_INTERVAL_MS)
      .pipe(exhaustMap(() => this.updateMetrics()))
      .subscribe();
  }

  onModuleDestroy(): void {
    this.updates?.unsubscribe();
  }

  private async updateMetrics(): Promise<void> {
    try {
      const [topics, deadLetters] = await Promise.all([
        this.offsets.fetchTopicLags(),
        this.offsets.fetchDeadLetterPartitions(),
      ]);
      this.clearMetrics();
      this.setTopicMetrics(topics);
      this.setDeadLetterMetrics(deadLetters);
    } catch (error) {
      this.clearMetrics();
      this.logger.error({ err: error }, "Kafka metrics were not updated");
    }
  }

  private setTopicMetrics(topics: TopicLag[]): void {
    for (const { name, partitions, groups } of topics) {
      topicMessages.set({ topic: name }, countMessages(partitions));
      for (const group of groups) {
        groupLag.set(
          { consumer_group: group.id, topic: name },
          sumGroupLag(group),
        );
      }
    }
  }

  private setDeadLetterMetrics(deadLetters: Map<string, PartitionEnd[]>): void {
    for (const [topic, partitions] of deadLetters) {
      deadLetterQueueSize.set({ topic }, countMessages(partitions));
    }
  }

  private clearMetrics(): void {
    groupLag.reset();
    topicMessages.reset();
    deadLetterQueueSize.reset();
  }
}
