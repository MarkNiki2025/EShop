import type { KafkaMessage } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import {
  buildCauseTrees,
  type CauseNode,
  listTraceSteps,
} from "@/features/order-trace/model/order-trace";

type MessageOptions = { causationId?: string; isDuplicate?: boolean };

const createMessage = (
  position: number,
  eventId: string,
  { causationId, isDuplicate = false }: MessageOptions = {},
): KafkaMessage => ({
  position,
  topic: "orders.events",
  partition: 0,
  offset: String(position),
  key: "order",
  event: {
    id: eventId,
    type: "OrderCreated",
    version: 1,
    occurredAt: "2026-12-30T12:00:00.000Z",
    correlationId: "correlation",
    causationId: causationId ?? null,
    payload: {},
  },
  rawValue: null,
  receivedAt: new Date(Date.UTC(2026, 11, 30) + position * 1_000).toISOString(),
  service: "orders",
  isDuplicate,
  error: null,
});

const toShape = ({ message, results }: CauseNode): unknown => [
  message.event?.id,
  ...results.map(toShape),
];

describe("buildCauseTrees", () => {
  it("puts every event under the event that caused it", () => {
    const messages = [
      createMessage(4, "paid", { causationId: "requested" }),
      createMessage(3, "link", { causationId: "requested" }),
      createMessage(2, "requested", { causationId: "created" }),
      createMessage(1, "created"),
    ];

    expect(buildCauseTrees(messages).map(toShape)).toEqual([
      ["created", ["requested", ["link"], ["paid"]]],
    ]);
  });

  it("counts a repeated event once", () => {
    const [root] = buildCauseTrees([
      createMessage(1, "created"),
      createMessage(2, "created", { isDuplicate: true }),
      createMessage(3, "reserved", { causationId: "created" }),
    ]);

    expect(root?.copyCount).toBe(2);
    expect(root?.results).toHaveLength(1);
  });

  it("keeps events whose cause is unknown as separate trees", () => {
    const trees = buildCauseTrees([
      createMessage(1, "created"),
      createMessage(2, "paid"),
      createMessage(3, "confirmed", { causationId: "missing" }),
    ]);

    expect(trees.map(({ hasLostCause }) => hasLostCause)).toEqual([
      false,
      true,
      true,
    ]);
  });
});

describe("listTraceSteps", () => {
  it("orders messages by time when a rebuild has changed their positions", () => {
    const messages = [
      { ...createMessage(1, "reserved"), receivedAt: "2026-12-30T00:00:02Z" },
      { ...createMessage(2, "created"), receivedAt: "2026-12-30T00:00:00Z" },
    ];

    const steps = listTraceSteps({ messages, handlings: [] });

    expect(
      steps.map(({ message, elapsedMs }) => [message.event?.id, elapsedMs]),
    ).toEqual([
      ["created", 0],
      ["reserved", 2_000],
    ]);
  });

  it("shows a skipped duplicate only next to the repeated message", () => {
    const createHandling = (outcome: "processed" | "duplicate") => ({
      eventId: "created",
      service: "inventory" as const,
      outcome,
      attempt: 1,
      error: null,
      handledAt: "2026-12-30T12:00:00.000Z",
    });
    const steps = listTraceSteps({
      messages: [
        createMessage(2, "created", { isDuplicate: true }),
        createMessage(1, "created"),
      ],
      handlings: [createHandling("processed"), createHandling("duplicate")],
    });

    expect(
      steps.map(({ elapsedMs, handlings }) => [
        elapsedMs,
        handlings.map(({ outcome }) => outcome),
      ]),
    ).toEqual([
      [0, ["processed"]],
      [1_000, ["duplicate"]],
    ]);
  });
});
