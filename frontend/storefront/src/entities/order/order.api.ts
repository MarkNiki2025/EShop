import {
  type CreateOrderRequest,
  type CreateOrderResponse,
  createOrderResponseSchema,
  IDEMPOTENCY_KEY_HEADER,
  type Order,
  orderSchema,
  ordersSchema,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function createOrder(
  request: CreateOrderRequest,
  idempotencyKey: string,
): Promise<CreateOrderResponse> {
  const { data } = await httpClient.post<unknown>("/orders", request, {
    headers: { [IDEMPOTENCY_KEY_HEADER]: idempotencyKey },
  });
  return createOrderResponseSchema.parse(data);
}

export async function getOrders(): Promise<Order[]> {
  const { data } = await httpClient.get<unknown>("/orders");
  return ordersSchema.parse(data);
}

export async function getOrder(orderId: string): Promise<Order> {
  const { data } = await httpClient.get<unknown>(
    `/orders/${encodeURIComponent(orderId)}`,
  );
  return orderSchema.parse(data);
}
