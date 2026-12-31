import { randomUUID } from "node:crypto";
import { createEvent, type OutboxService } from "@eshop/shared/kafka";
import type { Product } from "@/generated/prisma/client.js";
import type { PrismaService } from "./prisma.service.js";

interface ProductStore {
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

    const { id, name, imageUrl, price, stock } = product;
    const event = createEvent(
      "ProductChanged",
      { id, name, imageUrl, price, available: stock },
      { correlationId: randomUUID() },
    );
    await outbox.add(transaction, id, event);
  });
}
