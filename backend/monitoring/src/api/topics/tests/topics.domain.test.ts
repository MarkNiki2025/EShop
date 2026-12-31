import { topicSchema } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import { buildTopic, EMPTY_TOPIC_METRICS } from "@/api/topics/topics.domain.js";

const topic = {
  name: "orders.events",
  partitions: [{ partition: 0, startOffset: "0", endOffset: "5" }],
  groups: [
    {
      id: "gateway",
      partitions: [{ partition: 0, committedOffset: "4", lag: 1 }],
    },
  ],
};
const labels = { topic: "orders.events", consumer_group: "gateway" };
const at = "2026-12-31T10:00:00.000Z";

describe("buildTopic", () => {
  it("keeps the current lag when Prometheus has no data", () => {
    const result = buildTopic(topic, EMPTY_TOPIC_METRICS);
    expect(topicSchema.parse(result)).toMatchObject({
      messagesPerMinute: null,
      groups: [
        { p95ProcessingMs: null, lagHistory: [], partitions: [{ lag: 1 }] },
      ],
    });
  });

  it("takes the metrics of the same topic and group", () => {
    const other = { ...labels, consumer_group: "inventory" };
    const result = buildTopic(topic, {
      messagesPerMinute: [{ labels: { topic: "orders.events" }, value: 4.26 }],
      p95ProcessingSeconds: [
        { labels: other, value: 9 },
        { labels, value: 0.05 },
      ],
      lagHistory: [{ labels, points: [{ at, value: 3 }] }],
    });
    expect(topicSchema.parse(result)).toMatchObject({
      messagesPerMinute: 4.3,
      groups: [{ p95ProcessingMs: 50, lagHistory: [{ at, lag: 3 }] }],
    });
  });

  it("shows no processing time when nothing was processed", () => {
    const result = buildTopic(topic, {
      ...EMPTY_TOPIC_METRICS,
      p95ProcessingSeconds: [{ labels, value: Number.NaN }],
    });
    expect(result.groups[0]?.p95ProcessingMs).toBeNull();
  });
});
