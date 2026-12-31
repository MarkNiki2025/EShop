import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import type { ReceivedMessage } from "@/internal/kafka-messages/kafka-messages.service.js";
import { type MessageHeaders, readFailure } from "./dead-letter-headers.js";

export interface ReceivedDeadLetter extends ReceivedMessage {
  headers?: MessageHeaders;
}

@Injectable()
export class DeadLetterMessagesService {
  constructor(private readonly prisma: PrismaService) {}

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
  }
}
