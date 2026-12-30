import type { KafkaMessage } from "@eshop/shared/contracts";
import { describe, expect, it } from "vitest";
import {
  addNewerMessages,
  getNewestPosition,
  type MessagePages,
} from "@/features/events-feed/model/message-pages";
import { loadNewerMessages } from "@/features/events-feed/model/newer-messages";

const createMessage = (position: number): KafkaMessage => ({
  position,
  topic: "orders.events",
  partition: 0,
  offset: String(position),
  key: null,
  event: null,
  rawValue: "{",
  receivedAt: "2026-12-30T12:00:00.000Z",
  service: null,
  isDuplicate: false,
  error: "Invalid JSON",
});

const createPages = (...pages: number[][]): MessagePages => ({
  pages: pages.map((positions) => ({
    messages: positions.map(createMessage),
    hasMore: true,
  })),
  pageParams: pages.map(() => undefined),
});

const listPositions = ({ pages }: MessagePages): number[] =>
  pages.flatMap(({ messages }) => messages.map(({ position }) => position));

const serverPositions = Array.from({ length: 700 }, (_, index) => index + 1);

const loadPageAfter = async (after: number) => {
  const newer = serverPositions.filter((position) => position > after);
  return {
    messages: newer.slice(0, 50).reverse().map(createMessage),
    hasMore: newer.length > 50,
  };
};

describe("addNewerMessages", () => {
  it("keeps the newest first and drops messages it already has", () => {
    const pages = createPages([5, 4], [3, 2]);
    const newer = [7, 5, 6].map(createMessage);

    expect(listPositions(addNewerMessages(pages, newer))).toEqual([
      7, 6, 5, 4, 3, 2,
    ]);
  });

  it("cuts a very long list without a gap before the older pages", () => {
    const pages = createPages([5, 4], [3, 2]);
    const newer = Array.from({ length: 2_500 }, (_, index) =>
      createMessage(index + 6),
    );
    const result = addNewerMessages(pages, newer);

    expect(result.pages).toHaveLength(1);
    expect(result.pages[0]?.hasMore).toBe(true);
    expect(getNewestPosition(result)).toBe(2_505);
    expect(listPositions(result)).toHaveLength(2_000);
  });
});

describe("loadNewerMessages", () => {
  it("loads every message missed during a pause", async () => {
    const newer = await loadNewerMessages(400, loadPageAfter);
    const positions = newer
      ?.map(({ position }) => position)
      .sort((a, b) => a - b);

    expect(positions).toEqual(serverPositions.slice(400));
  });

  it("gives up when too many messages were missed", async () => {
    expect(await loadNewerMessages(1, loadPageAfter)).toBeUndefined();
  });
});
