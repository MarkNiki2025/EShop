import type { OrderStatus } from "@eshop/shared/contracts";

const PAYMENT_TIMEOUT_MS = 2 * 60_000;

const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  created: ["reserved", "cancelled"],
  reserved: ["payment", "confirmed", "cancelled"],
  payment: ["confirmed", "cancelled"],
  confirmed: [],
  cancelled: [],
};

export function canChangeStatus(from: OrderStatus, to: OrderStatus): boolean {
  return allowedTransitions[from].includes(to);
}

export function calculateExpiry(reservedAt: Date): Date {
  return new Date(reservedAt.getTime() + PAYMENT_TIMEOUT_MS);
}
