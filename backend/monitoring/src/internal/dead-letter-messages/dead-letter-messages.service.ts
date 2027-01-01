import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { type Observable, Subject } from "rxjs";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import type { ReceivedMessage } from "@/internal/kafka-messages/kafka-messages.service.js";
import { type MessageHeaders, readFailure } from "./dead-letter-headers.js";

export interface ReceivedDeadLetter extends ReceivedMessage {
  headers?: MessageHeaders;
}

@Injectable()
export class DeadLetterMessagesService implements OnModuleDestroy {
  private readonly changes = new Subject<void>();

  constructor(private readonly prisma: PrismaService) {}

  watchChanges(): Observable<void> {
    return this.changes.asObservable();
  }

  announceChange(): void {
    this.changes.next();
  }

  async saveDeadLetters(
    topic: string,
    deadLetters: ReceivedDeadLetter[],
  ): Promise<void> {
    await this.prisma.deadLetter.createMany({
      data: deadLetters.map((deadLetter) => ({
        topic,
        queuePartition: deadLetter.partition,
        queueOffset: BigInt(deadLetter.offset),
        key: deadLetter.key && new Uint8Array(deadLetter.key),
        value: deadLetter.value && new Uint8Array(deadLetter.value),
        ...readFailure(deadLetter),
      })),
      skipDuplicates: true,
    });
    this.announceChange();
  }

  onModuleDestroy(): void {
    this.changes.complete();
  }
}
