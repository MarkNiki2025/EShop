import type { AppEvent } from "@eshop/shared/contracts";
import { OnEvent } from "@eshop/shared/kafka";
import { Injectable } from "@nestjs/common";
import type { Prisma } from "@/generated/prisma/client.js";

@Injectable()
export class ProductCopyService {
  @OnEvent("ProductChanged")
  async saveProductCopy(
    event: AppEvent<"ProductChanged">,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const { id, name, price } = event.payload;
    await transaction.productCopy.upsert({
      where: { id },
      create: {
        id,
        name,
        price,
      },
      update: {
        id,
        name,
        price,
      },
    });
  }
}
