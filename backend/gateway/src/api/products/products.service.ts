import {
  type AppEvent,
  isScenarioProduct,
  type Product,
} from "@eshop/shared/contracts";
import { OnEvent, runAfterCommit } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import { LiveUpdatesService } from "@/api/live-updates/live-updates.service.js";
import type {
  Prisma,
  Product as SavedProduct,
} from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { StockChangesService } from "@/internal/stock-changes/stock-changes.service.js";

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveUpdates: LiveUpdatesService,
    private readonly stockChanges: StockChangesService,
  ) {}

  async getProducts(): Promise<Product[]> {
    const products = await this.prisma.product.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    return products.map(toProduct);
  }

  @OnEvent("ProductChanged")
  async saveProduct(
    event: AppEvent<"ProductChanged">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { id, ...data } = event.payload;
    if (isScenarioProduct(id)) return;

    const known = await transaction.product.findUnique({ where: { id } });
    const product = await transaction.product.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
    await this.stockChanges.finishChange(
      { causationId: event.causationId, status: "applied" },
      transaction,
    );
    runAfterCommit(() =>
      known
        ? this.liveUpdates.sendStock({
            productId: id,
            available: product.available,
          })
        : this.liveUpdates.sendProduct(toProduct(product)),
    );
  }
}

function toProduct({ createdAt, ...product }: SavedProduct): Product {
  return { ...product, createdAt: createdAt.toISOString() };
}
