import { z } from "zod";
import { customerSchema } from "@/contracts/customer.js";
import type { EventEnvelope } from "@/contracts/envelope.js";
import {
  cancelReasonSchema,
  createOrderRequestSchema,
  orderSchema,
} from "@/contracts/order.js";
import {
  createProductRequestSchema,
  priceSchema,
  productImageUrls,
  productStateSchema,
  stockChangeSchema,
} from "@/contracts/product.js";
import type { EventSchemas } from "@/contracts/registry.js";

const emailKindSchema = z.enum(["customer", "shop", "cancellation"]);

const orderId = z.uuid();
const paymentId = z.uuid();
const productId = z.uuid();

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
    2: z.object({
      orderId,
      paymentId,
      amount: priceSchema,
      isSimulated: z.boolean(),
    }),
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
    2: z.object({
      orderId,
      reason: cancelReasonSchema,
      customer: customerSchema.pick({ name: true, email: true }).nullable(),
    }),
  },
  EmailSent: { 1: z.object({ orderId, kind: emailKindSchema }) },
  CreateProduct: {
    1: createProductRequestSchema.extend({
      productId,
      imageUrl: z.enum(productImageUrls).nullable(),
    }),
    2: createProductRequestSchema.extend({ productId }),
  },
  ChangeStock: { 1: z.object({ productId, change: stockChangeSchema }) },
  ProductChanged: {
    1: productStateSchema.omit({ category: true }),
    2: productStateSchema,
  },
  StockChangeRejected: {
    1: z.object({ productId, change: stockChangeSchema }),
  },
} satisfies EventSchemas;

export type EventType = keyof typeof eventSchemas;

export const currentVersions = {
  CreateOrder: 1,
  OrderCreated: 1,
  OrderConfirmed: 1,
  OrderCancelled: 2,
  StockReserved: 1,
  StockReservationFailed: 1,
  StockReleased: 1,
  PaymentRequested: 2,
  PaymentLinkCreated: 1,
  PaymentSucceeded: 1,
  PaymentFailed: 1,
  PaymentRefunded: 1,
  CancelPayment: 1,
  EmailSent: 1,
  CreateProduct: 2,
  ChangeStock: 1,
  ProductChanged: 2,
  StockChangeRejected: 1,
} as const satisfies Record<EventType, number>;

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
  EmailSent: "notifications.events",
  CreateProduct: "products.commands",
  ChangeStock: "products.commands",
  ProductChanged: "products.events",
  StockChangeRejected: "products.events",
} as const satisfies Record<EventType, string>;

type CurrentSchemas = {
  [Type in EventType]: (typeof eventSchemas)[Type][(typeof currentVersions)[Type] &
    keyof (typeof eventSchemas)[Type]];
};

export type EventPayload<Type extends EventType> = z.infer<
  CurrentSchemas[Type]
>;

export type AppEvent<Type extends EventType = EventType> = Omit<
  EventEnvelope,
  "type" | "payload"
> & { type: Type; payload: EventPayload<Type> };
