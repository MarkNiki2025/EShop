import type { Order, OrderStatusUpdate } from "@eshop/shared/contracts";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { orderKeys } from "@/entities/order/order.queries";
import { createCacheHandlers } from "@/features/live-updates/model/live-updates.cache";

const order: Order = {
  id: "5c2f7d8e-1b3a-4c6d-8e9f-0a1b2c3d4e5f",
  createdAt: "2026-12-30T12:00:00.000Z",
  items: [],
  total: 129_900,
  status: "payment",
  cancelReason: null,
  isStockReturned: false,
  isRefunded: false,
};

const cancelledState = {
  status: "cancelled",
  cancelReason: "PAYMENT_TIMEOUT",
} as const;

function receiveUpdates(
  updates: Omit<OrderStatusUpdate, "orderId">[],
): (Order | undefined)[] {
  const queryClient = new QueryClient();
  queryClient.setQueryData(orderKeys.one(order.id), order);
  queryClient.setQueryData(orderKeys.all, [order]);

  const handlers = createCacheHandlers(queryClient);
  for (const update of updates) {
    handlers["order.status"]({ orderId: order.id, ...update });
  }
  return [
    queryClient.getQueryData<Order>(orderKeys.one(order.id)),
    queryClient.getQueryData<Order[]>(orderKeys.all)?.[0],
  ];
}

describe("order.status in the cache", () => {
  it("adds the returned stock and the refund after the cancellation", () => {
    const orders = receiveUpdates([
      { ...cancelledState, isStockReturned: false, isRefunded: false },
      { ...cancelledState, isStockReturned: true, isRefunded: false },
      { ...cancelledState, isStockReturned: true, isRefunded: true },
    ]);

    const expected = {
      ...order,
      ...cancelledState,
      isStockReturned: true,
      isRefunded: true,
    };
    expect(orders).toEqual([expected, expected]);
  });

  it("keeps known flags when an update does not have them", () => {
    const [saved] = receiveUpdates([
      { ...cancelledState, isStockReturned: true, isRefunded: true },
      cancelledState,
    ]);

    expect(saved).toMatchObject({ isStockReturned: true, isRefunded: true });
  });
});
