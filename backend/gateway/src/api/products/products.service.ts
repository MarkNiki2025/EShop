import type { AppEvent, Product } from "@eshop/shared/contracts";
import { OnEvent } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";
import { PrismaService } from "@/infra/prisma/prisma.service.js";

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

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
    const data = { name, imageUrl, price, available };
    await transaction.product.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  }
}
