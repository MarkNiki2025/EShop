import type {
  ConsumerGroup,
  ServiceName,
  Topic,
} from "@eshop/shared/contracts";

const PARTITIONS = [0, 1, 2, 3, 4, 5];
const MINUTE_MS = 60_000;
const HISTORY_STEP_MS = 30_000;
const HISTORY_LENGTH = 31;
const CYCLE_MINUTES = 10;
const FIRST_OFFSET = 5_000;

type MockTopic = {
  name: string;
  messagesPerMinute: number;
  groups: ServiceName[];
};

const MOCK_TOPICS: MockTopic[] = [
  {
    name: "orders.commands",
    messagesPerMinute: 14,
    groups: ["orders", "monitoring"],
  },
  {
    name: "orders.events",
    messagesPerMinute: 28,
    groups: ["gateway", "inventory", "notifications", "monitoring"],
  },
  {
    name: "inventory.events",
    messagesPerMinute: 14,
    groups: ["orders", "monitoring"],
  },
  {
    name: "payments.commands",
    messagesPerMinute: 11,
    groups: ["payments", "monitoring"],
  },
  {
    name: "payments.events",
    messagesPerMinute: 22,
    groups: ["gateway", "orders", "monitoring"],
  },
  {
    name: "products.events",
    messagesPerMinute: 2,
    groups: ["gateway", "orders", "monitoring"],
  },
];

const PROCESSING_MS: Record<ServiceName, number> = {
  gateway: 12,
  orders: 38,
  inventory: 140,
  payments: 420,
  notifications: 25,
  monitoring: 18,
};

export function getMockTopics(): Topic[] {
  const now = Math.floor(Date.now() / HISTORY_STEP_MS) * HISTORY_STEP_MS;
  return MOCK_TOPICS.map(({ name, messagesPerMinute, groups }) => {
    const endOffset = FIRST_OFFSET + (Math.floor(now / MINUTE_MS) % 1_000);
    return {
      name,
      messagesPerMinute,
      partitions: PARTITIONS.map((partition) => ({
        partition,
        endOffset: String(endOffset + partition),
      })),
      groups: groups.map((group) => createGroup(group, endOffset, now)),
    };
  });
}

function createGroup(
  service: ServiceName,
  endOffset: number,
  now: number,
): ConsumerGroup {
  const totalLag = getLagAt(service, now);
  return {
    id: service,
    p95ProcessingMs: PROCESSING_MS[service],
    partitions: PARTITIONS.map((partition) => {
      const lag =
        Math.floor(totalLag / PARTITIONS.length) +
        (partition < totalLag % PARTITIONS.length ? 1 : 0);
      return {
        partition,
        committedOffset: String(endOffset + partition - lag),
        lag,
      };
    }),
    lagHistory: Array.from({ length: HISTORY_LENGTH }, (_, index) => {
      const time = now - (HISTORY_LENGTH - 1 - index) * HISTORY_STEP_MS;
      return {
        at: new Date(time).toISOString(),
        lag: getLagAt(service, time),
      };
    }),
  };
}

function getLagAt(service: ServiceName, time: number): number {
  const minute = (time / MINUTE_MS) % CYCLE_MINUTES;
  if (service === "inventory" && minute >= 3 && minute < 6) {
    return Math.round((minute - 3) * 40);
  }
  if (service === "inventory" && minute >= 6 && minute < 8) {
    return Math.round((8 - minute) * 60);
  }
  return (time / HISTORY_STEP_MS + service.length) % 3;
}
