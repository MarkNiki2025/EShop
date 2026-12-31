import { Counter, Histogram } from "@prometheus-io/client";
import { metricsRegistry } from "@/backend-infra/metrics/metrics-registry.js";

type MessageOutcome = "processed" | "duplicate" | "failed";

interface MessageSource {
  consumerGroup: string;
  topic: string;
}

interface MessageDuration extends MessageSource {
  outcome: MessageOutcome;
  startedAt: number;
}

const DURATION_BUCKETS_SECONDS = [
  0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30,
];

const messageDuration = new Histogram({
  name: "kafka_message_duration_seconds",
  help: "Time of one attempt to process a message, without the wait before a retry",
  labelNames: ["consumer_group", "topic", "outcome"],
  buckets: DURATION_BUCKETS_SECONDS,
  registers: [metricsRegistry],
});

const messageRetries = new Counter({
  name: "kafka_message_retries_total",
  help: "Failed attempts after which the message is tried again",
  labelNames: ["consumer_group", "topic"],
  registers: [metricsRegistry],
});

const deadLetters = new Counter({
  name: "kafka_dead_letters_total",
  help: "Messages moved to the dead letter queue",
  labelNames: ["consumer_group", "topic"],
  registers: [metricsRegistry],
});

export function recordMessageDuration({
  consumerGroup,
  topic,
  outcome,
  startedAt,
}: MessageDuration): void {
  messageDuration.observe(
    { consumer_group: consumerGroup, topic, outcome },
    (performance.now() - startedAt) / 1000,
  );
}

export function countMessageRetry({
  consumerGroup,
  topic,
}: MessageSource): void {
  messageRetries.inc({ consumer_group: consumerGroup, topic });
}

export function countDeadLetter({ consumerGroup, topic }: MessageSource): void {
  deadLetters.inc({ consumer_group: consumerGroup, topic });
}
