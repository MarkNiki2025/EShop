import { z } from "zod";
import { customerSchema } from "@/contracts/customer.js";
import { priceSchema } from "@/contracts/product.js";

export const IDEMPOTENCY_KEY_HEADER = "Idempotency-Key";

export const orderStatusSchema = z.enum([
  "created",
  "reserved",
  "payment",
  "confirmed",
  "cancelled",
]);

export const cancelReasonSchema = z.enum([
  "OUT_OF_STOCK",
  "PAYMENT_FAILED",
  "PAYMENT_TIMEOUT",
]);

const orderStateShape = {
  status: orderStatusSchema,
  cancelReason: cancelReasonSchema.nullable(),
  isStockReturned: z.boolean().optional(),
  isRefunded: z.boolean().optional(),
};

type OrderState = z.infer<z.ZodObject<typeof orderStateShape>>;

const hasReasonOnlyWhenCancelled = ({ status, cancelReason }: OrderState) =>
  (status === "cancelled") === (cancelReason !== null);

const cancelReasonMismatch = {
  path: ["cancelReason"],
  message: "cancelReason must be set only for a cancelled order",
};

export const createOrderRequestSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.uuid(),
        quantity: z.int().positive(),
      }),
    )
    .min(1),
  customer: customerSchema,
});

export const createOrderResponseSchema = z.object({
  orderId: z.uuid(),
});

export const orderSchema = z
  .object({
    id: z.uuid(),
    createdAt: z.iso.datetime(),
    items: z.array(
      z.object({
        productId: z.uuid(),
        name: z.string().min(1),
        price: priceSchema,
        quantity: z.int().positive(),
      }),
    ),
    total: priceSchema,
    paymentUrl: z.url().optional(),
    ...orderStateShape,
  })
  .refine(hasReasonOnlyWhenCancelled, cancelReasonMismatch);

export const ordersSchema = z.array(orderSchema);

export const orderStatusUpdateSchema = z
  .object({
    orderId: z.uuid(),
    ...orderStateShape,
  })
  .refine(hasReasonOnlyWhenCancelled, cancelReasonMismatch);

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type CancelReason = z.infer<typeof cancelReasonSchema>;
export type CreateOrderRequest = z.infer<typeof createOrderRequestSchema>;
export type CreateOrderResponse = z.infer<typeof createOrderResponseSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderStatusUpdate = z.infer<typeof orderStatusUpdateSchema>;
