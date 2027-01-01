import { randomUUID } from "node:crypto";
import type { OutboxService } from "@eshop/shared/kafka";
import { createProductChanged } from "@/common/create-product-changed.js";
import type { Product } from "@/generated/prisma/client.js";
import type { PrismaService } from "./prisma.service.js";

export interface ProductStore {
  prisma: PrismaService;
  outbox: OutboxService;
}

export async function createMissingProduct(
  product: Product,
  { prisma, outbox }: ProductStore,
): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const { count } = await transaction.product.createMany({
      data: product,
      skipDuplicates: true,
    });
    if (count === 0) return;

    const event = createProductChanged(product, {
      correlationId: randomUUID(),
    });
    await outbox.add(transaction, product.id, event);
  });
}
