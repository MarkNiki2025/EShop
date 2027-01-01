import {
  type CreateProductRequest,
  type CreateProductResponse,
  createProductResponseSchema,
  IDEMPOTENCY_KEY_HEADER,
  type ManagedProduct,
  managedProductsSchema,
  PRODUCT_PHOTO_FIELD,
  type UploadProductPhotoResponse,
  uploadProductPhotoResponseSchema,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

type NewProduct = { request: CreateProductRequest; idempotencyKey: string };

type NewPhoto = { photo: File; idempotencyKey: string };

type StockChange = {
  productId: string;
  change: number;
  idempotencyKey: string;
};

const PHOTO_UPLOAD_TIMEOUT_MS = 60_000;

export async function getProducts(): Promise<ManagedProduct[]> {
  const { data } = await httpClient.get<unknown>("/ops/products");
  return managedProductsSchema.parse(data);
}

export async function uploadProductPhoto({
  photo,
  idempotencyKey,
}: NewPhoto): Promise<UploadProductPhotoResponse> {
  const form = new FormData();
  form.append(PRODUCT_PHOTO_FIELD, photo);
  const { data } = await httpClient.post<unknown>(
    "/ops/products/photos",
    form,
    {
      headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
      timeout: PHOTO_UPLOAD_TIMEOUT_MS,
    },
  );
  return uploadProductPhotoResponseSchema.parse(data);
}

export async function createProduct({
  request,
  idempotencyKey,
}: NewProduct): Promise<CreateProductResponse> {
  const { data } = await httpClient.post<unknown>("/ops/products", request, {
    headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
  });
  return createProductResponseSchema.parse(data);
}

export async function changeStock({
  productId,
  change,
  idempotencyKey,
}: StockChange): Promise<void> {
  await httpClient.post(
    `/ops/products/${encodeURIComponent(productId)}/stock-changes`,
    { change },
    { headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey } },
  );
}
