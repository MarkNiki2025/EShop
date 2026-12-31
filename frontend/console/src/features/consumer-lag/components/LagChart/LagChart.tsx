"use client";

import { serviceNameSchema, type Topic } from "@eshop/shared/contracts";
import {
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildLagHistory,
  type LagPoint,
  listGroupLags,
} from "@/features/consumer-lag/model/consumer-lag";
import { formatClock } from "@/shared/lib/format-time";
import styles from "./LagChart.module.scss";

const AXIS_TICK = { fill: "var(--color-muted)", fontSize: 12 };
const TOOLTIP_STYLE = {
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  background: "var(--color-background)",
};
const TOOLTIP_TEXT_STYLE = { color: "var(--color-text)" };

function getGroupColor(groupId: string): string {
  const service = serviceNameSchema.safeParse(groupId);
  return service.success
    ? `var(--color-${service.data})`
    : "var(--color-muted)";
}

export function LagChart({ topics }: { topics: Topic[] }) {
  const groups = listGroupLags(topics);
  const history = buildLagHistory(topics);

  return (
    <figure className={styles.chart}>
      <figcaption>Lag груп за останні 15 хвилин, повідомлень</figcaption>
      <ul className={styles.legend}>
        {groups.map(({ groupId, lag }) => (
          <li key={groupId}>
            <span
              className={styles.swatch}
              style={{ background: getGroupColor(groupId) }}
            />
            {groupId} <strong>{lag}</strong>
          </li>
        ))}
      </ul>
      {history.length === 0 ? (
        <p>Історії поки немає: Prometheus ще не передав даних.</p>
      ) : (
        <LineChart
          responsive
          className={styles.plot}
          data={history}
          margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="time"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={formatClock}
            tick={AXIS_TICK}
            stroke="var(--color-border)"
            minTickGap={32}
          />
          <YAxis
            allowDecimals={false}
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip
            labelFormatter={(time) => formatClock(Number(time))}
            contentStyle={TOOLTIP_STYLE}
            itemStyle={TOOLTIP_TEXT_STYLE}
            cursor={{ stroke: "var(--color-muted)" }}
          />
          {groups.map(({ groupId }) => (
            <Line
              key={groupId}
              name={groupId}
              dataKey={({ lags }: LagPoint) => lags[groupId]}
              stroke={getGroupColor(groupId)}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      )}
    </figure>
  );
}
