import { z } from "zod";

export const priceSchema = z.int().nonnegative();

export const productSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1),
  imageUrl: z.string().min(1).nullable(),
  price: priceSchema,
  available: z.int().nonnegative(),
});

export const productsSchema = z.array(productSchema);

export type Product = z.infer<typeof productSchema>;
