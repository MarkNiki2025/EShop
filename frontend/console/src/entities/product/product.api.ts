import {
  type CreateProductRequest,
  type CreateProductResponse,
  createProductResponseSchema,
  IDEMPOTENCY_KEY_HEADER,
  type ManagedProduct,
  managedProductsSchema,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

type NewProduct = { request: CreateProductRequest; idempotencyKey: string };

type StockChange = {
  productId: string;
  change: number;
  idempotencyKey: string;
};

export async function getProducts(): Promise<ManagedProduct[]> {
  const { data } = await httpClient.get<unknown>("/ops/products");
  return managedProductsSchema.parse(data);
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
