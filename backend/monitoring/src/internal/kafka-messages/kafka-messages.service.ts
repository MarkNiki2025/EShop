import type { KafkaMessage } from "@eshop/shared/contracts";
import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { endWith, ignoreElements, type Observable, Subject } from "rxjs";
import { Prisma } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import {
  readEventDetails,
  readMessageContent,
  toKafkaMessage,
  toStorableText,
} from "./kafka-message.domain.js";

export interface ReceivedMessage {
  partition: number;
  offset: string;
  key: Buffer | null;
  value: Buffer | null;
  timestamp: string;
}

type MessageRow = Prisma.KafkaMessageCreateManyInput;

@Injectable()
export class KafkaMessagesService implements OnModuleDestroy {
  private readonly saved = new Subject<KafkaMessage>();

  constructor(private readonly prisma: PrismaService) {}

  watchSaved(): Observable<KafkaMessage> {
    return this.saved.asObservable();
  }

  watchStop(): Observable<true> {
    return this.saved.pipe(ignoreElements(), endWith(true as const));
  }

  async saveMessages(
    topic: string,
    messages: ReceivedMessage[],
  ): Promise<void> {
    const rows = messages.map((message) => this.toRow(topic, message));
    const savedEventIds = await this.findSavedEventIds(rows);
    const created = await this.prisma.kafkaMessage.createManyAndReturn({
      data: this.markDuplicates(rows, savedEventIds),
      skipDuplicates: true,
    });
    this.announce(created.map(toKafkaMessage));
  }

  onModuleDestroy(): void {
    this.saved.complete();
  }

  private announce(messages: KafkaMessage[]): void {
    for (const message of messages) this.saved.next(message);
  }

  private toRow(topic: string, message: ReceivedMessage): MessageRow {
    const { partition, offset, key, value, timestamp } = message;
    const { event, rawValue, error } = readMessageContent(value);
    return {
      topic,
      partition,
      offset: BigInt(offset),
      key: key && toStorableText(key.toString()),
      event: event ? (event as Prisma.InputJsonObject) : Prisma.DbNull,
      rawValue,
      error,
      receivedAt: new Date(Number(timestamp)),
      isDuplicate: false,
      ...(event && readEventDetails(event)),
    };
  }

  private async findSavedEventIds(rows: MessageRow[]): Promise<Set<string>> {
    const eventIds = rows.flatMap(({ eventId }) => eventId ?? []);
    const saved = await this.prisma.kafkaMessage.findMany({
      where: { eventId: { in: eventIds } },
      select: { eventId: true },
    });
    return new Set(saved.flatMap(({ eventId }) => eventId ?? []));
  }

  private markDuplicates(
    rows: MessageRow[],
    savedEventIds: ReadonlySet<string>,
  ): MessageRow[] {
    const seen = new Set(savedEventIds);
    return rows.map((row) => {
      if (!row.eventId) return row;
      const isDuplicate = seen.has(row.eventId);
      seen.add(row.eventId);
      return { ...row, isDuplicate };
    });
  }
}
