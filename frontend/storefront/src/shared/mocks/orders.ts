import {
  type CreateOrderRequest,
  type Order,
  type OrderStatus,
  orderSchema,
  type Product,
} from "@eshop/shared/contracts";
import { z } from "zod";
import { mockProducts } from "@/shared/mocks/products";

const STORAGE_KEY = "mock-customer-orders";
const STAGE_MS = 5_000;
const STAGES: OrderStatus[] = ["created", "reserved", "payment", "confirmed"];

const savedOrderSchema = z.object({ email: z.string(), order: orderSchema });

type SavedOrder = z.infer<typeof savedOrderSchema>;

const cancelledOrder: Order = {
  id: "5c2f7d8e-1b3a-4c6d-8e9f-0a1b2c3d4e5f",
  createdAt: "2026-12-28T15:30:00.000Z",
  items: [
    {
      productId: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d02",
      name: "Wireless mouse",
      price: 129900,
      quantity: 1,
    },
  ],
  total: 129900,
  status: "cancelled",
  cancelReason: "PAYMENT_TIMEOUT",
  isStockReturned: true,
  isRefunded: true,
};

function readSavedOrders(): SavedOrder[] {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved
    ? z.array(savedOrderSchema).parse(JSON.parse(saved))
    : [{ email: "olena@example.com", order: cancelledOrder }];
}

function withCurrentStatus(order: Order): Order {
  if (order.status === "cancelled") {
    return order;
  }

  const age = Date.now() - new Date(order.createdAt).getTime();
  const stage = Math.min(Math.floor(age / STAGE_MS), STAGES.length - 1);
  return { ...order, status: STAGES[stage] ?? order.status };
}

export function getMockOrders(customerEmail: string): Order[] {
  return readSavedOrders()
    .filter(({ email }) => email === customerEmail)
    .map(({ order }) => withCurrentStatus(order));
}

export function createMockOrder(
  email: string,
  { items }: CreateOrderRequest,
): string {
  const orderItems = items.flatMap(({ productId, quantity }) =>
    mockProducts
      .filter(({ id }) => id === productId)
      .map(({ name, price }) => ({ productId, name, price, quantity })),
  );
  const order: Order = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    items: orderItems,
    total: orderItems.reduce(
      (total, { price, quantity }) => total + price * quantity,
      0,
    ),
    status: "created",
    cancelReason: null,
  };

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify([{ email, order }, ...readSavedOrders()]),
  );
  return order.id;
}

export function getMockProducts(): Product[] {
  const activeItems = readSavedOrders()
    .filter(({ order }) => order.status !== "cancelled")
    .flatMap(({ order }) => order.items);

  return mockProducts.map((product) => {
    const ordered = activeItems
      .filter(({ productId }) => productId === product.id)
      .reduce((sum, { quantity }) => sum + quantity, 0);
    return { ...product, available: Math.max(product.available - ordered, 0) };
  });
}
