import type { Topic } from "@eshop/shared/contracts";
import {
  Injectable,
  Logger,
  type MessageEvent,
  type OnModuleDestroy,
} from "@nestjs/common";
import { map, type Observable, Subject } from "rxjs";
import { repeatWhileWatched } from "@/common/repeat-while-watched.js";
import { KafkaOffsetsService } from "@/internal/kafka-offsets/kafka-offsets.service.js";
import { PrometheusService } from "@/internal/prometheus/prometheus.service.js";
import {
  buildTopic,
  EMPTY_TOPIC_METRICS,
  type TopicMetrics,
} from "./topics.domain.js";

const REFRESH_INTERVAL_MS = 5_000;
const LAG_HISTORY_SECONDS = 15 * 60;
const LAG_HISTORY_STEP_SECONDS = 30;
const MESSAGES_PER_MINUTE_QUERY =
  "sum by (topic) (rate(kafka_topic_messages[1m])) * 60";
const P95_PROCESSING_QUERY =
  "histogram_quantile(0.95, sum by (consumer_group, topic, le) (rate(kafka_message_duration_seconds_bucket[15m])))";
const LAG_QUERY = "max by (consumer_group, topic) (kafka_consumer_group_lag)";

@Injectable()
export class TopicsService implements OnModuleDestroy {
  private readonly logger = new Logger(TopicsService.name);
  private readonly stopped = new Subject<void>();
  private readonly updates = repeatWhileWatched({
    load: () => this.getTopics(),
    intervalMs: REFRESH_INTERVAL_MS,
    until: this.stopped,
    onError: (error) =>
      this.logger.warn({ err: error }, "Topics could not be read from Kafka"),
  });

  constructor(
    private readonly offsets: KafkaOffsetsService,
    private readonly prometheus: PrometheusService,
  ) {}

  async getTopics(): Promise<Topic[]> {
    const [topics, metrics] = await Promise.all([
      this.offsets.fetchTopicLags(),
      this.fetchMetricsOrEmpty(),
    ]);
    return topics.map((topic) => buildTopic(topic, metrics));
  }

  watch(): Observable<MessageEvent> {
    return this.updates.pipe(
      map((topics) => ({ type: "topics.state", data: topics })),
    );
  }

  onModuleDestroy(): void {
    this.stopped.next();
  }

  private async fetchMetricsOrEmpty(): Promise<TopicMetrics> {
    try {
      return await this.fetchMetrics();
    } catch (error) {
      this.logger.warn(
        { err: error },
        "Prometheus did not answer, topics are shown without its metrics",
      );
      return EMPTY_TOPIC_METRICS;
    }
  }

  private async fetchMetrics(): Promise<TopicMetrics> {
    const [messagesPerMinute, p95ProcessingSeconds, lagHistory] =
      await Promise.all([
        this.prometheus.queryNow(MESSAGES_PER_MINUTE_QUERY),
        this.prometheus.queryNow(P95_PROCESSING_QUERY),
        this.prometheus.queryRange({
          query: LAG_QUERY,
          periodSeconds: LAG_HISTORY_SECONDS,
          stepSeconds: LAG_HISTORY_STEP_SECONDS,
        }),
      ]);
    return { messagesPerMinute, p95ProcessingSeconds, lagHistory };
  }
}
