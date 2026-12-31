import { describe, expect, it } from "vitest";
import {
  buildPageQuery,
  PAGE_SIZE,
  toNewestFirstPage,
} from "@/api/events/events.domain.js";

const positions = (from: number, count: number): number[] =>
  Array.from({ length: count }, (_, index) => from + index);

describe("buildPageQuery", () => {
  it("reads older messages newest first", () => {
    const query = buildPageQuery({}, { before: 100 });

    expect(query.where.position).toEqual({ lt: 100 });
    expect(query.orderBy).toEqual({ position: "desc" });
  });

  it("reads the closest newer messages", () => {
    const query = buildPageQuery({}, { after: 100 });

    expect(query.where.position).toEqual({ gt: 100 });
    expect(query.orderBy).toEqual({ position: "asc" });
  });

  it("keeps only messages with an error when asked", () => {
    expect(buildPageQuery({ errorsOnly: true }, {}).where.error).toEqual({
      not: null,
    });
    expect(buildPageQuery({ errorsOnly: false }, {}).where.error).toBe(
      undefined,
    );
  });
});

describe("toNewestFirstPage", () => {
  it("cuts the extra row and reports that there is more", () => {
    const page = toNewestFirstPage(positions(1, PAGE_SIZE + 1), {});

    expect(page.rows).toHaveLength(PAGE_SIZE);
    expect(page.hasMore).toBe(true);
  });

  it("turns newer messages back to newest first", () => {
    const page = toNewestFirstPage([101, 102, 103], { after: 100 });

    expect(page).toEqual({ rows: [103, 102, 101], hasMore: false });
  });
});
