import type { AppEvent } from "@eshop/shared/contracts";
import { createEvent } from "@eshop/shared/kafka";
import type { Product } from "@/generated/prisma/client.js";

interface ProductChangedOptions {
  correlationId?: string;
}

export function createProductChanged(
  { stock, ...product }: Product,
  options: ProductChangedOptions = {},
): AppEvent<"ProductChanged"> {
  return createEvent(
    "ProductChanged",
    { ...product, available: stock },
    options,
  );
}
