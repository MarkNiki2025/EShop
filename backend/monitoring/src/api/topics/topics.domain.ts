import type { Topic } from "@eshop/shared/contracts";
import type { TopicLag } from "@/internal/kafka-offsets/kafka-offsets.domain.js";
import type {
  MetricHistory,
  MetricValue,
} from "@/internal/prometheus/prometheus.service.js";

export interface TopicMetrics {
  messagesPerMinute: MetricValue[];
  p95ProcessingSeconds: MetricValue[];
  lagHistory: MetricHistory[];
}

export const EMPTY_TOPIC_METRICS: TopicMetrics = {
  messagesPerMinute: [],
  p95ProcessingSeconds: [],
  lagHistory: [],
};

export function buildTopic(
  { name, partitions, groups }: TopicLag,
  metrics: TopicMetrics,
): Topic {
  const messagesPerMinute = findTopicValue(metrics.messagesPerMinute, name);
  return {
    name,
    messagesPerMinute:
      messagesPerMinute === null ? null : roundToTenth(messagesPerMinute),
    partitions: partitions.map(({ partition, endOffset }) => ({
      partition,
      endOffset,
    })),
    groups: groups.map(({ id, partitions: groupPartitions }) => {
      const isSameGroup = createGroupMatcher(name, id);
      const p95Seconds = toFiniteValue(
        metrics.p95ProcessingSeconds.find(isSameGroup)?.value,
      );
      return {
        id,
        p95ProcessingMs: p95Seconds === null ? null : p95Seconds * 1000,
        partitions: groupPartitions,
        lagHistory: (metrics.lagHistory.find(isSameGroup)?.points ?? []).map(
          ({ at, value }) => ({ at, lag: value }),
        ),
      };
    }),
  };
}

function createGroupMatcher(
  topic: string,
  groupId: string,
): (metric: { labels: Record<string, string> }) => boolean {
  return ({ labels }) =>
    labels.topic === topic && labels.consumer_group === groupId;
}

function findTopicValue(values: MetricValue[], topic: string): number | null {
  return toFiniteValue(
    values.find(({ labels }) => labels.topic === topic)?.value,
  );
}

function toFiniteValue(value: number | undefined): number | null {
  return value !== undefined && Number.isFinite(value) ? value : null;
}

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}
