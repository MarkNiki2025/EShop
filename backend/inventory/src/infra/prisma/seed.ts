import { OutboxService } from "@eshop/shared/kafka";
import { PrismaService } from "@/infra/prisma/prisma.service.js";
import { createMissingProduct } from "./create-missing-product.js";
import { fillMissingCategory } from "./fill-missing-category.js";
import { seedProducts } from "./seed-products.js";

const prisma = new PrismaService(process.env.DATABASE_URL ?? "");
const outbox = new OutboxService();

for (const product of seedProducts) {
  await createMissingProduct(product, { prisma, outbox });
  await fillMissingCategory(product, { prisma, outbox });
}

await prisma.$disconnect();
