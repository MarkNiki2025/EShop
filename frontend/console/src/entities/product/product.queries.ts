import { queryOptions } from "@tanstack/react-query";
import { getProducts } from "@/entities/product/product.api";

const REFRESH_INTERVAL_MS = 2_000;

export const productsQueryOptions = queryOptions({
  queryKey: ["products"],
  queryFn: getProducts,
  refetchInterval: REFRESH_INTERVAL_MS,
});
