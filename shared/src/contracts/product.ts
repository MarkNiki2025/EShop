import { z } from "zod";

export const PRODUCT_NAME_MAX_LENGTH = 100;
export const PRODUCT_PRICE_MAX = 100_000_000;
export const STOCK_CHANGE_MAX = 100_000;
export const PRODUCT_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PRODUCT_PHOTO_FIELD = "photo";

export const productPhotoTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const productCategories = [
  "computers",
  "peripherals",
  "audio",
  "mobile",
  "storage",
  "video",
  "home",
  "other",
] as const;

export const productImageUrls = [
  "/photos/armchair.svg",
  "/photos/backpack.svg",
  "/photos/battery-charging.svg",
  "/photos/cable.svg",
  "/photos/camera.svg",
  "/photos/cpu.svg",
  "/photos/gamepad-2.svg",
  "/photos/hard-drive.svg",
  "/photos/headphones.svg",
  "/photos/keyboard.jpg",
  "/photos/lamp-desk.svg",
  "/photos/laptop-stand.jpg",
  "/photos/laptop.svg",
  "/photos/memory-stick.svg",
  "/photos/mic.svg",
  "/photos/monitor.svg",
  "/photos/mouse.jpg",
  "/photos/printer.svg",
  "/photos/projector.svg",
  "/photos/router.svg",
  "/photos/smartphone.svg",
  "/photos/speaker.svg",
  "/photos/tablet.svg",
  "/photos/tv.svg",
  "/photos/usb-hub.jpg",
  "/photos/usb.svg",
  "/photos/watch.svg",
  "/photos/webcam.svg",
] as const;

export const productCategorySchema = z.enum(productCategories);

const PRODUCT_PHOTO_FOLDER = "/products/photos/";

export const uploadedPhotoUrlSchema = z
  .string()
  .startsWith(PRODUCT_PHOTO_FOLDER)
  .refine((url) => z.uuid().safeParse(getProductPhotoId(url)).success);

export const productImageUrlSchema = z.union([
  z.enum(productImageUrls),
  uploadedPhotoUrlSchema,
]);

export const priceSchema = z.int().nonnegative();

export const productStateSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1),
  imageUrl: z.string().min(1).nullable(),
  price: priceSchema,
  available: z.int().nonnegative(),
  category: productCategorySchema,
});

export const productSchema = productStateSchema.extend({
  createdAt: z.iso.datetime(),
});

export const productsSchema = z.array(productSchema);

export const createProductRequestSchema = z.object({
  name: z.string().trim().min(1).max(PRODUCT_NAME_MAX_LENGTH),
  category: productCategorySchema,
  price: z.int().positive().max(PRODUCT_PRICE_MAX),
  stock: z.int().nonnegative().max(STOCK_CHANGE_MAX),
  imageUrl: productImageUrlSchema.nullable(),
});

export const uploadProductPhotoResponseSchema = z.object({
  imageUrl: uploadedPhotoUrlSchema,
});

export const createProductResponseSchema = z.object({ productId: z.uuid() });

export const stockChangeSchema = z
  .int()
  .min(-STOCK_CHANGE_MAX)
  .max(STOCK_CHANGE_MAX)
  .refine((change) => change !== 0);

export const changeStockRequestSchema = z.object({ change: stockChangeSchema });

export const stockChangeStatusSchema = z.enum([
  "pending",
  "applied",
  "rejected",
]);

export const managedProductSchema = productSchema.extend({
  lastStockChange: z
    .object({ change: z.int(), status: stockChangeStatusSchema })
    .nullable(),
});

export const managedProductsSchema = z.array(managedProductSchema);

export type ProductCategory = z.infer<typeof productCategorySchema>;
export type Product = z.infer<typeof productSchema>;
export type CreateProductRequest = z.infer<typeof createProductRequestSchema>;
export type CreateProductResponse = z.infer<typeof createProductResponseSchema>;
export type UploadProductPhotoResponse = z.infer<
  typeof uploadProductPhotoResponseSchema
>;
export type ChangeStockRequest = z.infer<typeof changeStockRequestSchema>;
export type StockChangeStatus = z.infer<typeof stockChangeStatusSchema>;
export type ManagedProduct = z.infer<typeof managedProductSchema>;

export function createProductPhotoUrl(photoId: string): string {
  return `${PRODUCT_PHOTO_FOLDER}${photoId}`;
}

export function getProductPhotoId(url: string): string {
  return url.slice(PRODUCT_PHOTO_FOLDER.length);
}
