import type { OrderStatus } from "@eshop/shared/contracts";

const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  created: ["reserved", "cancelled"],
  reserved: ["payment", "cancelled"],
  payment: ["confirmed", "cancelled"],
  confirmed: [],
  cancelled: [],
};

export function canChangeStatus(from: OrderStatus, to: OrderStatus): boolean {
  return allowedTransitions[from].includes(to);
}
