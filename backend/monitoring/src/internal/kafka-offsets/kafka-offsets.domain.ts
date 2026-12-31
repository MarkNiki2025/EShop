export interface PartitionEnd {
  partition: number;
  startOffset: string;
  endOffset: string;
}

export interface GroupPosition {
  groupId: string;
  topic: string;
  partition: number;
  committedOffset: string | null;
}

export interface PartitionLag {
  partition: number;
  committedOffset: string | null;
  lag: number;
}

export interface GroupLag {
  id: string;
  partitions: PartitionLag[];
}

export interface TopicLag {
  name: string;
  partitions: PartitionEnd[];
  groups: GroupLag[];
}

export function parseCommittedOffset(offset: string): string | null {
  return BigInt(offset) < 0n ? null : offset;
}

export function calculateLag(
  { startOffset, endOffset }: PartitionEnd,
  committedOffset: string | null,
): number {
  const start = BigInt(startOffset);
  const committed = committedOffset === null ? start : BigInt(committedOffset);
  const nextOffset = committed > start ? committed : start;
  const lag = BigInt(endOffset) - nextOffset;
  return lag > 0n ? Number(lag) : 0;
}

export function buildTopicLag(
  topic: { name: string; partitions: PartitionEnd[] },
  positions: GroupPosition[],
): TopicLag {
  const topicPositions = positions.filter((item) => item.topic === topic.name);
  const groupIds = [...new Set(topicPositions.map(({ groupId }) => groupId))];
  return {
    ...topic,
    groups: groupIds.sort().map((id) => ({
      id,
      partitions: topic.partitions.map((end) => {
        const committedOffset =
          topicPositions.find(
            (item) => item.groupId === id && item.partition === end.partition,
          )?.committedOffset ?? null;
        return {
          partition: end.partition,
          committedOffset,
          lag: calculateLag(end, committedOffset),
        };
      }),
    })),
  };
}

export function sumGroupLag({ partitions }: GroupLag): number {
  return partitions.reduce((total, { lag }) => total + lag, 0);
}

export function countMessages(partitions: PartitionEnd[]): number {
  return partitions.reduce(
    (total, { startOffset, endOffset }) =>
      total + Number(BigInt(endOffset) - BigInt(startOffset)),
    0,
  );
}
