import type { AppEvent } from "@eshop/shared/contracts";
import { createEvent, OnEvent, OutboxService } from "@eshop/shared/kafka";
import { Injectable, Logger } from "@nestjs/common";
import { createProductChanged } from "@/common/create-product-changed.js";
import type { Prisma } from "@/generated/prisma/client.js";

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(private readonly outbox: OutboxService) {}

  @OnEvent("CreateProduct")
  async createProduct(
    event: AppEvent<"CreateProduct">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { productId, ...details } = event.payload;
    const [product] = await transaction.product.createManyAndReturn({
      data: { id: productId, ...details },
      skipDuplicates: true,
    });
    if (!product) {
      this.logger.warn({ productId }, "Product already exists");
      return;
    }
    await this.outbox.add(
      transaction,
      productId,
      createProductChanged(product),
    );
  }

  @OnEvent("ChangeStock")
  async changeStock(
    event: AppEvent<"ChangeStock">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { productId, change } = event.payload;
    const [product] = await transaction.product.updateManyAndReturn({
      where: { id: productId, stock: { gte: -change } },
      data: { stock: { increment: change } },
    });
    await this.outbox.add(
      transaction,
      productId,
      product
        ? createProductChanged(product)
        : createEvent("StockChangeRejected", { productId, change }),
    );
  }
}
