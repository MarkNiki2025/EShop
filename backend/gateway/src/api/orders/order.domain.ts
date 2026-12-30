import type { Order } from "@eshop/shared/contracts";

type OrderItem = Order["items"][number];

export function calculateTotal(items: OrderItem[]): number {
  return items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
}
