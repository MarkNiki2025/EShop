import {
  type OrderSummariesPage,
  type OrderTrace,
  orderSummariesPageSchema,
  orderTraceSchema,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getOrders(before?: number): Promise<OrderSummariesPage> {
  const { data } = await httpClient.get<unknown>("/ops/orders", {
    params: { before },
  });
  return orderSummariesPageSchema.parse(data);
}

export async function getOrderTrace(orderId: string): Promise<OrderTrace> {
  const { data } = await httpClient.get<unknown>(
    `/ops/orders/${encodeURIComponent(orderId)}`,
  );
  return orderTraceSchema.parse(data);
}
