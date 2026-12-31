import type { PageCursor } from "@eshop/shared/contracts";

export const PAGE_SIZE = 50;

export function toNewestFirstPage<Row>(
  rows: Row[],
  { after }: PageCursor,
): { rows: Row[]; hasMore: boolean } {
  const page = rows.slice(0, PAGE_SIZE);
  return {
    rows: after === undefined ? page : page.toReversed(),
    hasMore: rows.length > PAGE_SIZE,
  };
}
