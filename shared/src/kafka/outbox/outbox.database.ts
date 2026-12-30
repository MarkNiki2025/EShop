import type { AppEvent } from "@/contracts/events.js";

export const OUTBOX_DATABASE = Symbol("OUTBOX_DATABASE");

interface OutboxRow {
  position: bigint;
  key: string;
  event: unknown;
}

export interface OutboxTransaction {
  outboxEvent: {
    create(args: {
      data: { eventId: string; topic: string; key: string; event: AppEvent };
    }): PromiseLike<unknown>;
  };
}

export interface OutboxDatabase {
  outboxEvent: {
    findMany(args: {
      where: { sentAt: null };
      orderBy: { position: "asc" };
      take: number;
    }): PromiseLike<OutboxRow[]>;
    update(args: {
      where: { position: bigint };
      data: { sentAt: Date };
    }): PromiseLike<unknown>;
  };
}
