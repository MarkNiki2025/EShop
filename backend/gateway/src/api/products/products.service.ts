import {
  type AppEvent,
  isScenarioProduct,
  type Product,
} from "@eshop/shared/contracts";
import { OnEvent, runAfterCommit } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import { LiveUpdatesService } from "@/api/live-updates/live-updates.service.js";
import type { Prisma } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveUpdates: LiveUpdatesService,
  ) {}

  async getProducts(): Promise<Product[]> {
    return this.prisma.product.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
  }

  @OnEvent("ProductChanged")
  async saveProduct(
    event: AppEvent<"ProductChanged">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { id, name, imageUrl, price, available } = event.payload;
    if (isScenarioProduct(id)) return;

    const data = { name, imageUrl, price, available };
    await transaction.product.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
    runAfterCommit(() =>
      this.liveUpdates.sendStock({ productId: id, available }),
    );
  }
}
