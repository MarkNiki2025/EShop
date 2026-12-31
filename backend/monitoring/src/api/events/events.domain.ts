import type {
  KafkaMessage,
  KafkaMessageFilters,
  PageCursor,
} from "@eshop/shared/contracts";

export const PAGE_SIZE = 50;

export interface PageQuery {
  where: {
    service?: string;
    type?: string;
    correlationId?: string;
    error?: { not: null };
    position?: { lt: number } | { gt: number };
  };
  orderBy: { position: "asc" | "desc" };
  take: number;
}

export function buildPageQuery(
  { service, type, correlationId, errorsOnly }: KafkaMessageFilters,
  { before, after }: PageCursor,
): PageQuery {
  return {
    where: {
      service,
      type,
      correlationId,
      ...(errorsOnly && { error: { not: null } }),
      ...(before !== undefined && { position: { lt: before } }),
      ...(after !== undefined && { position: { gt: after } }),
    },
    orderBy: { position: after === undefined ? "desc" : "asc" },
    take: PAGE_SIZE + 1,
  };
}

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

export function matchesFilters(
  message: KafkaMessage,
  { service, type, correlationId, errorsOnly }: KafkaMessageFilters,
): boolean {
  return (
    (!service || message.service === service) &&
    (!type || message.event?.type === type) &&
    (!correlationId || message.event?.correlationId === correlationId) &&
    (!errorsOnly || message.error !== null)
  );
}
