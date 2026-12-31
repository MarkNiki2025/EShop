import { Injectable } from "@nestjs/common";
import { Prisma } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import {
  readEventDetails,
  readMessageContent,
  toStorableText,
} from "./kafka-message.domain.js";

export interface ReceivedMessage {
  topic: string;
  partition: number;
  offset: string;
  key: Buffer | null;
  value: Buffer | null;
  timestamp: string;
}

type MessageRow = Prisma.KafkaMessageCreateManyInput;

@Injectable()
export class KafkaMessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async saveMessages(messages: ReceivedMessage[]): Promise<void> {
    const rows = messages.map((message) => this.toRow(message));
    const savedEventIds = await this.findSavedEventIds(rows);
    await this.prisma.kafkaMessage.createMany({
      data: this.markDuplicates(rows, savedEventIds),
      skipDuplicates: true,
    });
  }

  private toRow(message: ReceivedMessage): MessageRow {
    const { topic, partition, offset, key, value, timestamp } = message;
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
