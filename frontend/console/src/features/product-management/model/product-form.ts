import {
  type CreateProductRequest,
  createProductRequestSchema,
  PRODUCT_PHOTO_MAX_BYTES,
  PRODUCT_PRICE_MAX,
  productImageUrls,
  productPhotoTypes,
  STOCK_CHANGE_MAX,
} from "@eshop/shared/contracts";
import { z } from "zod";

const KOPIYKAS_IN_HRYVNIA = 100;
const NO_IMAGE = "";

const { name, category, stock } = createProductRequestSchema.shape;

export const productFormSchema = z.object({
  name,
  category,
  stock,
  priceInHryvnias: z
    .number()
    .min(1 / KOPIYKAS_IN_HRYVNIA)
    .max(PRODUCT_PRICE_MAX / KOPIYKAS_IN_HRYVNIA),
  imageUrl: z.enum([NO_IMAGE, ...productImageUrls]),
  photo: z
    .file()
    .mime([...productPhotoTypes], "Підходять лише JPG, PNG і WebP")
    .max(PRODUCT_PHOTO_MAX_BYTES, "Фото більше за 10 МБ")
    .nullable(),
});

export const stockChangeFormSchema = z.object({
  amount: z.int().min(1).max(STOCK_CHANGE_MAX),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
type ProductDetails = Omit<ProductFormValues, "photo" | "imageUrl"> & {
  imageUrl: string;
};
export type StockChangeFormValues = z.infer<typeof stockChangeFormSchema>;

export function toCreateProductRequest({
  priceInHryvnias,
  imageUrl,
  ...values
}: ProductDetails): CreateProductRequest {
  return {
    ...values,
    price: Math.round(priceInHryvnias * KOPIYKAS_IN_HRYVNIA),
    imageUrl: imageUrl === NO_IMAGE ? null : imageUrl,
  };
}
