import { randomUUID } from "node:crypto";
import { createEvent } from "@eshop/shared/kafka";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { OutboxService } from "@/outbox/outbox.service.js";
import { seedProducts } from "./seed-products.js";

const prisma = new PrismaService(process.env.DATABASE_URL ?? "");
const outbox = new OutboxService();

for (const product of seedProducts) {
  await prisma.$transaction(async (tx) => {
    if (await tx.product.findUnique({ where: { id: product.id } })) {
      return;
    }

    await tx.product.create({
      data: product,
    });

    const { id, name, imageUrl, price, stock } = product;
    const event = createEvent(
      "ProductChanged",
      {
        id,
        name,
        imageUrl,
        price,
        available: stock,
      },
      { correlationId: randomUUID() },
    );
    await outbox.add(tx, product.id, event);
  });
}

await prisma.$disconnect();
