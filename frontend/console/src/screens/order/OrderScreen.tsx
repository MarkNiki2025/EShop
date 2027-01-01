"use client";

import type { OrderTrace } from "@eshop/shared/contracts";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { CopyButton } from "@/components/CopyButton/CopyButton";
import { LiveStatus } from "@/components/LiveStatus/LiveStatus";
import { QueryError } from "@/components/QueryError/QueryError";
import { OrderStatus } from "@/entities/order/components/OrderStatus/OrderStatus";
import { orderTraceQueryOptions } from "@/entities/order/order.queries";
import { useLiveRefresh } from "@/features/live-query/useLiveRefresh";
import { CauseTree } from "@/features/order-trace/components/CauseTree/CauseTree";
import { TraceLogs } from "@/features/order-trace/components/TraceLogs/TraceLogs";
import { TraceTimeline } from "@/features/order-trace/components/TraceTimeline/TraceTimeline";
import { formatPrice } from "@/shared/lib/format-price";
import { formatTime } from "@/shared/lib/format-time";
import { shortenId } from "@/shared/lib/shorten-id";
import styles from "./OrderScreen.module.scss";

const VIEWS = ["timeline", "causes"] as const;
const VIEW_LABELS: Record<(typeof VIEWS)[number], string> = {
  timeline: "Хронологія",
  causes: "Причини",
};

function describeProblems({ order, handlings }: OrderTrace): string {
  const retryCount = handlings.filter(
    ({ outcome }) => outcome === "retry",
  ).length;
  const problems = [
    order.errorCount > 0 && `помилки: ${order.errorCount}`,
    order.duplicateCount > 0 && `дублікати: ${order.duplicateCount}`,
    retryCount > 0 && `повторні спроби: ${retryCount}`,
  ].filter(Boolean);
  return problems.length > 0 ? problems.join(", ") : "немає";
}

export function OrderScreen({ orderId }: { orderId: string }) {
  const liveOrder = useMemo(
    () => ({
      path: `/ops/orders/${orderId}/stream`,
      queryKey: orderTraceQueryOptions(orderId).queryKey,
    }),
    [orderId],
  );
  const { isLost } = useLiveRefresh(liveOrder);
  const [view, setView] = useQueryState(
    "view",
    parseAsStringLiteral(VIEWS).withDefault("timeline"),
  );
  const {
    data: trace,
    dataUpdatedAt,
    error,
    isFetching,
    refetch,
  } = useQuery(orderTraceQueryOptions(orderId));
  const correlationId = trace?.messages.find(({ event }) => event)?.event
    ?.correlationId;

  return (
    <>
      <Link href="/orders">Усі замовлення</Link>
      <div className={styles.heading}>
        <h1>
          Замовлення {shortenId(orderId)} <CopyButton text={orderId} />
        </h1>
        {trace && <LiveStatus isLost={isLost} updatedAt={dataUpdatedAt} />}
      </div>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!trace && !error && <p>Завантаження…</p>}
      {trace && (
        <>
          <dl className={styles.summary}>
            <div>
              <dt>Статус</dt>
              <dd>
                <OrderStatus
                  status={trace.order.status}
                  cancelReason={trace.order.cancelReason}
                />
              </dd>
            </div>
            <div>
              <dt>Створено</dt>
              <dd>{formatTime(trace.order.createdAt)}</dd>
            </div>
            <div>
              <dt>Сума</dt>
              <dd>
                {trace.order.total === null
                  ? "невідома"
                  : formatPrice(trace.order.total)}
              </dd>
            </div>
            <div>
              <dt>Проблеми</dt>
              <dd>{describeProblems(trace)}</dd>
            </div>
            {correlationId && (
              <div>
                <dt>correlationId</dt>
                <dd>
                  <Link href={`/events?correlationId=${correlationId}`}>
                    {shortenId(correlationId)}
                  </Link>{" "}
                  <CopyButton text={correlationId} />
                </dd>
              </div>
            )}
          </dl>
          <fieldset className={styles.views}>
            <legend>Вигляд подій</legend>
            {VIEWS.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={view === name}
                onClick={() => setView(name)}
              >
                {VIEW_LABELS[name]}
              </button>
            ))}
          </fieldset>
          <section className={styles.panel} aria-label={VIEW_LABELS[view]}>
            {view === "timeline" ? (
              <TraceTimeline
                messages={trace.messages}
                handlings={trace.handlings}
              />
            ) : (
              <CauseTree messages={trace.messages} />
            )}
          </section>
          <section className={styles.panel}>
            <h2>Логи</h2>
            <TraceLogs logs={trace.logs} />
          </section>
        </>
      )}
    </>
  );
}
