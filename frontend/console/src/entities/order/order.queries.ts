import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { getOrders, getOrderTrace } from "@/entities/order/order.api";

export const ordersQueryOptions = infiniteQueryOptions({
  queryKey: ["orders"],
  queryFn: ({ pageParam: before }) => getOrders(before),
  initialPageParam: undefined as number | undefined,
  getNextPageParam: ({ orders, hasMore }) =>
    hasMore ? orders.at(-1)?.position : undefined,
});

export const orderTraceQueryOptions = (orderId: string) =>
  queryOptions({
    queryKey: ["orders", orderId],
    queryFn: () => getOrderTrace(orderId),
  });
