import { z } from "zod";
import { customerSchema } from "@/contracts/customer.js";
import type { EventEnvelope } from "@/contracts/envelope.js";
import {
  cancelReasonSchema,
  createOrderRequestSchema,
  orderSchema,
} from "@/contracts/order.js";
import { priceSchema, productSchema } from "@/contracts/product.js";
import type { EventSchemas } from "@/contracts/registry.js";

const orderId = z.uuid();
const paymentId = z.uuid();

export const eventSchemas = {
  CreateOrder: {
    1: createOrderRequestSchema.extend({ orderId }),
  },
  OrderCreated: {
    1: z.object({
      orderId,
      customer: customerSchema.pick({ name: true, email: true }),
      items: orderSchema.shape.items.min(1),
      total: priceSchema,
    }),
  },
  StockReserved: { 1: z.object({ orderId }) },
  StockReservationFailed: {
    1: z.object({ orderId, productIds: z.array(z.uuid()).min(1) }),
  },
  StockReleased: { 1: z.object({ orderId }) },
  PaymentRequested: {
    1: z.object({ orderId, paymentId, amount: priceSchema }),
  },
  PaymentLinkCreated: {
    1: z.object({ orderId, paymentId, url: z.url() }),
  },
  PaymentSucceeded: { 1: z.object({ orderId, paymentId }) },
  PaymentFailed: { 1: z.object({ orderId, paymentId }) },
  PaymentRefunded: {
    1: z.object({ orderId, paymentId, amount: priceSchema }),
  },
  CancelPayment: { 1: z.object({ orderId }) },
  OrderConfirmed: {
    1: z.object({
      orderId,
      customer: customerSchema,
      items: orderSchema.shape.items.min(1),
      total: priceSchema,
    }),
  },
  OrderCancelled: {
    1: z.object({ orderId, reason: cancelReasonSchema }),
  },
  ProductChanged: { 1: productSchema },
} satisfies EventSchemas;

export type EventType = keyof typeof eventSchemas;

export const eventTopics = {
  CreateOrder: "orders.commands",
  OrderCreated: "orders.events",
  OrderConfirmed: "orders.events",
  OrderCancelled: "orders.events",
  StockReserved: "inventory.events",
  StockReservationFailed: "inventory.events",
  StockReleased: "inventory.events",
  PaymentRequested: "payments.commands",
  PaymentLinkCreated: "payments.events",
  PaymentSucceeded: "payments.events",
  PaymentFailed: "payments.events",
  PaymentRefunded: "payments.events",
  CancelPayment: "payments.commands",
  ProductChanged: "products.events",
} as const satisfies Record<EventType, string>;

export type EventPayload<Type extends EventType> = z.infer<
  (typeof eventSchemas)[Type][1]
>;

export type AppEvent<Type extends EventType = EventType> = Omit<
  EventEnvelope,
  "type" | "payload"
> & { type: Type; payload: EventPayload<Type> };
