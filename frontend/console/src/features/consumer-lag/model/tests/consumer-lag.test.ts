import type { ConsumerGroup, Topic } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import {
  buildLagHistory,
  listGroupLags,
} from "@/features/consumer-lag/model/consumer-lag";

const createGroup = (
  id: string,
  partitionLags: number[],
  history: [string, number][],
): ConsumerGroup => ({
  id,
  p95ProcessingMs: null,
  partitions: partitionLags.map((lag, partition) => ({
    partition,
    committedOffset: null,
    lag,
  })),
  lagHistory: history.map(([time, lag]) => ({
    at: `2026-12-30T${time}:00.000Z`,
    lag,
  })),
});

const createTopic = (name: string, groups: ConsumerGroup[]): Topic => ({
  name,
  messagesPerMinute: 1,
  partitions: [],
  groups,
});

const topics = [
  createTopic("orders.events", [
    createGroup(
      "orders",
      [2, 3],
      [
        ["12:01", 5],
        ["12:00", 1],
      ],
    ),
    createGroup("inventory", [0, 0], [["12:01", 0]]),
  ]),
  createTopic("payments.events", [
    createGroup("orders", [4, 0], [["12:01", 4]]),
  ]),
];

describe("listGroupLags", () => {
  it("adds up every partition of every topic the group reads", () => {
    expect(listGroupLags(topics)).toEqual([
      { groupId: "inventory", lag: 0 },
      { groupId: "orders", lag: 9 },
    ]);
  });
});

describe("buildLagHistory", () => {
  it("adds up topics at the same moment and sorts by time", () => {
    expect(buildLagHistory(topics)).toEqual([
      { time: Date.parse("2026-12-30T12:00:00.000Z"), lags: { orders: 1 } },
      {
        time: Date.parse("2026-12-30T12:01:00.000Z"),
        lags: { orders: 9, inventory: 0 },
      },
    ]);
  });
});
