import type {
  liveUpdateSchemas,
  Order,
  Product,
} from "@eshop/shared/contracts";
import type { EventStreamHandlers } from "@eshop/shared/frontend";
import type { QueryClient } from "@tanstack/react-query";
import { orderKeys } from "@/entities/order/order.queries";
import { productKeys } from "@/entities/product/product.queries";

export function createCacheHandlers(
  queryClient: QueryClient,
): EventStreamHandlers<typeof liveUpdateSchemas> {
  return {
    "product.stock": ({ productId, available }) =>
      queryClient.setQueryData<Product[]>(productKeys.all, (products) =>
        products?.map((product) =>
          product.id === productId ? { ...product, available } : product,
        ),
      ),
    "order.status": ({ orderId, status, cancelReason }) => {
      queryClient.setQueryData<Order>(
        orderKeys.one(orderId),
        (order) => order && { ...order, status, cancelReason },
      );
      queryClient.setQueryData<Order[]>(orderKeys.all, (orders) =>
        orders?.map((order) =>
          order.id === orderId ? { ...order, status, cancelReason } : order,
        ),
      );
      if (status === "payment") {
        queryClient.invalidateQueries({ queryKey: orderKeys.one(orderId) });
      }
    },
  };
}

export async function refetchLiveData(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: productKeys.all }),
    queryClient.invalidateQueries({ queryKey: orderKeys.all }),
  ]);
}
