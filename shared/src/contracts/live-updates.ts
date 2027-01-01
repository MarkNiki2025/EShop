import { z } from "zod";
import { orderStatusUpdateSchema } from "@/contracts/order.js";
import { productSchema } from "@/contracts/product.js";

export const productStockUpdateSchema = z.object({
  productId: productSchema.shape.id,
  available: productSchema.shape.available,
});

export const liveUpdateSchemas = {
  "product.added": productSchema,
  "product.stock": productStockUpdateSchema,
  "order.status": orderStatusUpdateSchema,
};

export type LiveUpdateName = keyof typeof liveUpdateSchemas;
export type ProductStockUpdate = z.infer<typeof productStockUpdateSchema>;
