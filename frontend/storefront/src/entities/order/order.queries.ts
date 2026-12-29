import { queryOptions } from "@tanstack/react-query";
import { getOrder, getOrders } from "@/entities/order/order.api";

export const orderKeys = {
  all: ["orders"] as const,
  one: (orderId: string) => [...orderKeys.all, orderId] as const,
};

export const ordersQueryOptions = queryOptions({
  queryKey: orderKeys.all,
  queryFn: getOrders,
  staleTime: 0,
});

export const orderQueryOptions = (orderId: string) =>
  queryOptions({
    queryKey: orderKeys.one(orderId),
    queryFn: () => getOrder(orderId),
    staleTime: 0,
  });
