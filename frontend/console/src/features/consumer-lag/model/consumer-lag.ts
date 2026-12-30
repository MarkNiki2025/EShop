import type { ConsumerGroup, Topic } from "@eshop/shared/contracts";

export type LagPoint = { time: number; lags: Record<string, number> };
export type GroupLag = { groupId: string; lag: number };

export function getGroupLag({ partitions }: ConsumerGroup): number {
  return partitions.reduce((total, { lag }) => total + lag, 0);
}

export function listGroupLags(topics: Topic[]): GroupLag[] {
  const lags = new Map<string, number>();
  for (const group of topics.flatMap(({ groups }) => groups)) {
    lags.set(group.id, (lags.get(group.id) ?? 0) + getGroupLag(group));
  }
  return [...lags]
    .map(([groupId, lag]) => ({ groupId, lag }))
    .sort((first, second) => first.groupId.localeCompare(second.groupId));
}

export function buildLagHistory(topics: Topic[]): LagPoint[] {
  const points = new Map<number, LagPoint>();
  for (const { id, lagHistory } of topics.flatMap(({ groups }) => groups)) {
    for (const { at, lag } of lagHistory) {
      const time = Date.parse(at);
      const point = points.get(time) ?? { time, lags: {} };
      point.lags[id] = (point.lags[id] ?? 0) + lag;
      points.set(time, point);
    }
  }
  return [...points.values()].sort((first, second) => first.time - second.time);
}
