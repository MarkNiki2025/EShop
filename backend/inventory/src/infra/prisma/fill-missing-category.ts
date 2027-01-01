import { randomUUID } from "node:crypto";
import { createProductChanged } from "@/common/create-product-changed.js";
import type { Product } from "@/generated/prisma/client.js";
import type { ProductStore } from "./create-missing-product.js";

export async function fillMissingCategory(
  { id, category }: Product,
  { prisma, outbox }: ProductStore,
): Promise<void> {
  if (category === "other") return;
  await prisma.$transaction(async (transaction) => {
    const [product] = await transaction.product.updateManyAndReturn({
      where: { id, category: "other" },
      data: { category },
    });
    if (!product) return;

    const event = createProductChanged(product, {
      correlationId: randomUUID(),
    });
    await outbox.add(transaction, id, event);
  });
}
