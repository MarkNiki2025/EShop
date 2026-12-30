import type { LiveUpdateName } from "@eshop/shared/contracts";
import { getSignedInEmail } from "@/shared/mocks/auth";
import { getMockOrders, getMockProducts } from "@/shared/mocks/orders";

const CHECK_INTERVAL_MS = 1_000;

let activeTimer: ReturnType<typeof setInterval> | undefined;

type MockUpdate = { id: string; event: LiveUpdateName; data: object };

function getCurrentState(email: string | undefined): MockUpdate[] {
  const orders = email ? getMockOrders(email) : [];

  return [
    ...getMockProducts().map(({ id, available }) => ({
      id,
      event: "product.stock" as const,
      data: { productId: id, available },
    })),
    ...orders.map(({ id, status, cancelReason }) => ({
      id,
      event: "order.status" as const,
      data: { orderId: id, status, cancelReason },
    })),
  ];
}

export function streamMockUpdates(
  send: (event: LiveUpdateName, data: object) => void,
): void {
  const email = getSignedInEmail();
  const sent = new Map(
    getCurrentState(email).map(({ id, data }) => [id, JSON.stringify(data)]),
  );

  clearInterval(activeTimer);
  activeTimer = setInterval(() => {
    for (const { id, event, data } of getCurrentState(email)) {
      const serialized = JSON.stringify(data);
      if (sent.get(id) !== serialized) {
        send(event, data);
        sent.set(id, serialized);
      }
    }
  }, CHECK_INTERVAL_MS);
}
