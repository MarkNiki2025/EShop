import type { LiveUpdateName } from "@eshop/shared/contracts";
import { getMockOrders, getMockProducts } from "@/shared/mocks/orders";

const CHECK_INTERVAL_MS = 1_000;

type MockUpdate = { id: string; event: LiveUpdateName; data: object };

function getCurrentState(): MockUpdate[] {
  return [
    ...getMockProducts().map(({ id, available }) => ({
      id,
      event: "product.stock" as const,
      data: { productId: id, available },
    })),
    ...getMockOrders().map(({ id, status, cancelReason }) => ({
      id,
      event: "order.status" as const,
      data: { orderId: id, status, cancelReason },
    })),
  ];
}

export function streamMockUpdates(
  send: (event: LiveUpdateName, data: object) => void,
) {
  const sent = new Map(
    getCurrentState().map(({ id, data }) => [id, JSON.stringify(data)]),
  );

  const timer = setInterval(() => {
    for (const { id, event, data } of getCurrentState()) {
      const serialized = JSON.stringify(data);
      if (sent.get(id) === serialized) {
        continue;
      }
      try {
        send(event, data);
        sent.set(id, serialized);
      } catch {
        clearInterval(timer);
        return;
      }
    }
  }, CHECK_INTERVAL_MS);
}
