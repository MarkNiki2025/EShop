import type { DeadLettersPage } from "@eshop/shared/contracts";
import { Injectable } from "@nestjs/common";
import { PAGE_SIZE, toNewestFirstPage } from "@/common/pagination.js";
import type {
  DeadLetterDecisionStatus,
  DeadLetter as DeadLetterRow,
  Prisma,
} from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { DeadLetterReplayService } from "@/internal/dead-letter-replay/dead-letter-replay.service.js";
import {
  filterByPlaces,
  getQueuePlace,
  toDeadLetters,
} from "./dead-letters.domain.js";

const REPLAY_TIMEOUT_MS = 30_000;

interface Decision {
  positions: number[];
  status: DeadLetterDecisionStatus;
}

@Injectable()
export class DeadLettersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly replayer: DeadLetterReplayService,
  ) {}

  async getPage(before?: number): Promise<DeadLettersPage> {
    const found = await this.prisma.deadLetter.findMany({
      where: { position: { lt: before } },
      orderBy: { position: "desc" },
      take: PAGE_SIZE + 1,
    });
    const { rows, hasMore } = toNewestFirstPage(found, { before });
    const decisions = await this.prisma.deadLetterDecision.findMany({
      where: { OR: rows.map(getQueuePlace) },
    });
    return { deadLetters: toDeadLetters(rows, decisions), hasMore };
  }

  async replay(positions: number[]): Promise<void> {
    await this.prisma.$transaction(
      async (transaction) => {
        const decided = await this.saveDecisions(transaction, {
          positions,
          status: "replayed",
        });
        if (decided.length > 0) await this.replayer.publishOriginals(decided);
      },
      { timeout: REPLAY_TIMEOUT_MS },
    );
  }

  async discard(positions: number[]): Promise<void> {
    await this.prisma.$transaction((transaction) =>
      this.saveDecisions(transaction, { positions, status: "discarded" }),
    );
  }

  private async saveDecisions(
    transaction: Prisma.TransactionClient,
    { positions, status }: Decision,
  ): Promise<DeadLetterRow[]> {
    const selected = await transaction.deadLetter.findMany({
      where: { position: { in: positions } },
      orderBy: { position: "asc" },
    });
    const saved = await transaction.deadLetterDecision.createManyAndReturn({
      data: selected.map((row) => ({ ...getQueuePlace(row), status })),
      skipDuplicates: true,
    });
    return filterByPlaces(selected, saved);
  }
}
