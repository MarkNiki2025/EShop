import { type Product, productsSchema } from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getProducts(): Promise<Product[]> {
  const { data } = await httpClient.get<unknown>("/products");
  return productsSchema.parse(data);
}
