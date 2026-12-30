import type { OrderStatus } from "@eshop/shared/contracts";

const statusesInOrder: OrderStatus[] = ["created", "reserved", "payment"];

export function getStatusesBefore(status: OrderStatus): OrderStatus[] {
  const position = statusesInOrder.indexOf(status);
  return position === -1
    ? [...statusesInOrder]
    : statusesInOrder.slice(0, position);
}
