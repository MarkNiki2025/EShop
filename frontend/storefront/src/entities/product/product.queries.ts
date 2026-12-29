import { queryOptions } from "@tanstack/react-query";
import { getProducts } from "@/entities/product/product.api";

export const productKeys = {
  all: ["products"] as const,
};

export const productsQueryOptions = queryOptions({
  queryKey: productKeys.all,
  queryFn: getProducts,
});
