import type { Order, OrderStatus } from "@eshop/shared/contracts";

const statusesInOrder: OrderStatus[] = ["created", "reserved", "payment"];

type OrderItem = Order["items"][number];

export function getStatusesBefore(status: OrderStatus): OrderStatus[] {
  const position = statusesInOrder.indexOf(status);
  return position === -1
    ? [...statusesInOrder]
    : statusesInOrder.slice(0, position);
}

export function calculateTotal(items: OrderItem[]): number {
  return items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
}
