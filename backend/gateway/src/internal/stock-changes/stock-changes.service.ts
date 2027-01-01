import type { AppEvent } from "@eshop/shared/contracts";
import { createEvent, OnEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import type { Prisma, StockChangeStatus } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { isUniqueViolation } from "@/infra/prisma/unique-violation.js";

export interface NewStockChange {
  productId: string;
  change: number;
  idempotencyKey: string;
  correlationId: string;
}

interface FinishedStockChange {
  causationId: string | null;
  status: StockChangeStatus;
}

@Injectable()
export class StockChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
  ) {}

  async isRequested(idempotencyKey: string): Promise<boolean> {
    const change = await this.prisma.stockChange.findUnique({
      where: { idempotencyKey },
      select: { eventId: true },
    });
    return change !== null;
  }

  async requestChange(newChange: NewStockChange): Promise<void> {
    try {
      await this.saveChange(newChange);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }

  async finishChange(
    { causationId, status }: FinishedStockChange,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    if (!causationId) return;
    await transaction.stockChange.updateMany({
      where: { eventId: causationId },
      data: { status },
    });
  }

  @OnEvent("StockChangeRejected")
  async rejectChange(
    { causationId }: AppEvent<"StockChangeRejected">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    await this.finishChange({ causationId, status: "rejected" }, transaction);
  }

  private async saveChange({
    productId,
    change,
    idempotencyKey,
    correlationId,
  }: NewStockChange): Promise<void> {
    const command = createEvent(
      "ChangeStock",
      { productId, change },
      { correlationId },
    );
    await this.prisma.$transaction(async (transaction) => {
      await transaction.stockChange.create({
        data: { eventId: command.id, idempotencyKey, productId, change },
      });
      await this.outbox.add(transaction, productId, command);
    });
  }
}
