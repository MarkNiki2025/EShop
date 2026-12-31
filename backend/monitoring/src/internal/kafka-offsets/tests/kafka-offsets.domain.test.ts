import { describe, expect, it } from "vitest";
import {
  buildTopicLag,
  calculateLag,
  parseCommittedOffset,
} from "@/internal/kafka-offsets/kafka-offsets.domain.js";

describe("calculateLag", () => {
  it.each([
    ["the messages after the committed offset", "0", "10", "7", 3],
    ["every stored message when nothing is committed", "4", "10", null, 6],
    ["only stored messages when older ones are deleted", "4", "10", "1", 6],
    ["zero when the commit is newer than the end", "0", "10", "12", 0],
  ])("counts %s", (_, startOffset, endOffset, committed, lag) => {
    const end = { partition: 0, startOffset, endOffset };
    expect(calculateLag(end, committed)).toBe(lag);
  });
});

describe("parseCommittedOffset", () => {
  it("treats a negative offset as not committed", () => {
    expect(parseCommittedOffset("-1001")).toBeNull();
    expect(parseCommittedOffset("0")).toBe("0");
  });
});

describe("buildTopicLag", () => {
  const partitions = [
    { partition: 0, startOffset: "0", endOffset: "5" },
    { partition: 1, startOffset: "0", endOffset: "2" },
  ];
  const position = { groupId: "orders", topic: "orders.events", partition: 0 };

  it("shows a group that reads the topic but has committed nothing", () => {
    const topic = buildTopicLag({ name: "orders.events", partitions }, [
      { ...position, committedOffset: null },
    ]);
    expect(topic.groups).toEqual([
      {
        id: "orders",
        partitions: [
          { partition: 0, committedOffset: null, lag: 5 },
          { partition: 1, committedOffset: null, lag: 2 },
        ],
      },
    ]);
  });

  it("prefers the committed offset over the assignment", () => {
    const [group] = buildTopicLag({ name: "orders.events", partitions }, [
      { ...position, committedOffset: "4" },
      { ...position, committedOffset: null },
      { ...position, topic: "payments.events", committedOffset: "1" },
    ]).groups;
    expect(group?.partitions[0]).toEqual({
      partition: 0,
      committedOffset: "4",
      lag: 1,
    });
  });
});
