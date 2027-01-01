import { z } from "zod";
import { customerSchema } from "@/contracts/customer.js";
import { eventEnvelopeSchema } from "@/contracts/envelope.js";
import type { EventType } from "@/contracts/events.js";
import { orderSchema } from "@/contracts/order.js";

export const serviceNameSchema = z.enum([
  "gateway",
  "orders",
  "inventory",
  "payments",
  "notifications",
  "monitoring",
]);

export type ServiceName = z.infer<typeof serviceNameSchema>;

export const stoppableServices = [
  "orders",
  "inventory",
  "payments",
  "notifications",
] as const satisfies ServiceName[];

export type StoppableServiceName = (typeof stoppableServices)[number];

export const eventProducers = {
  CreateOrder: "gateway",
  OrderCreated: "orders",
  OrderConfirmed: "orders",
  OrderCancelled: "orders",
  StockReserved: "inventory",
  StockReservationFailed: "inventory",
  StockReleased: "inventory",
  PaymentRequested: "orders",
  PaymentLinkCreated: "payments",
  PaymentSucceeded: "payments",
  PaymentFailed: "payments",
  PaymentRefunded: "payments",
  CancelPayment: "orders",
  EmailSent: "notifications",
  CreateProduct: "gateway",
  ChangeStock: "gateway",
  ProductChanged: "inventory",
  StockChangeRejected: "inventory",
} as const satisfies Record<EventType, ServiceName>;

const countSchema = z.int().nonnegative();
const rateSchema = z.number().min(0).max(1);
const positionSchema = z.int().positive();
const offsetSchema = z.string().regex(/^\d+$/);

const messageLocationShape = {
  topic: z.string().min(1),
  partition: countSchema,
  offset: offsetSchema,
};

const messageContentShape = {
  key: z.string().nullable(),
  event: eventEnvelopeSchema.nullable(),
  rawValue: z.string().nullable(),
};

type MessageContent = z.infer<z.ZodObject<typeof messageContentShape>>;

const hasEventOrRawValue = ({ event, rawValue }: MessageContent) =>
  (event === null) !== (rawValue === null);

const messageContentMismatch = {
  path: ["rawValue"],
  message: "rawValue must be set only when the event cannot be read",
};

export const operatorSchema = customerSchema.pick({ name: true, email: true });

export const serviceStateSchema = z.object({
  name: serviceNameSchema,
  isReady: z.boolean(),
  checkedAt: z.iso.datetime(),
});

export const serviceStatesSchema = z.array(serviceStateSchema);

export const kafkaMessageSchema = z
  .object({
    position: positionSchema,
    ...messageLocationShape,
    ...messageContentShape,
    receivedAt: z.iso.datetime(),
    service: serviceNameSchema.nullable(),
    isDuplicate: z.boolean(),
    error: z.string().min(1).nullable(),
  })
  .refine(hasEventOrRawValue, messageContentMismatch)
  .refine(({ event, error }) => event !== null || error !== null, {
    path: ["error"],
    message: "error must be set when the event cannot be read",
  });

export const kafkaMessagesPageSchema = z.object({
  messages: z.array(kafkaMessageSchema),
  hasMore: z.boolean(),
});

export const kafkaMessageFiltersSchema = z.object({
  service: serviceNameSchema.optional(),
  type: z.string().min(1).optional(),
  correlationId: z.string().min(1).optional(),
  errorsOnly: z.boolean().optional(),
});

export const pageCursorSchema = z
  .object({
    before: positionSchema.optional(),
    after: positionSchema.optional(),
  })
  .refine(({ before, after }) => before === undefined || after === undefined, {
    path: ["after"],
    message: "Use either before or after, not both",
  });

export const changeStreamSchemas = { changed: z.object({}) };

export const kafkaMessageStreamSchemas = {
  "kafka.message": kafkaMessageSchema,
};

export const serviceStateStreamSchemas = {
  "services.state": serviceStatesSchema,
};

export const orderSummarySchema = z.object({
  position: positionSchema,
  id: orderSchema.shape.id,
  createdAt: z.iso.datetime(),
  status: orderSchema.shape.status,
  cancelReason: orderSchema.shape.cancelReason,
  total: orderSchema.shape.total.nullable(),
  duplicateCount: countSchema,
  errorCount: countSchema,
});

export const orderSummariesPageSchema = z.object({
  orders: z.array(orderSummarySchema),
  hasMore: z.boolean(),
});

export const eventHandlingSchema = z.object({
  eventId: eventEnvelopeSchema.shape.id,
  service: serviceNameSchema,
  outcome: z.enum(["processed", "duplicate", "retry", "dead-letter"]),
  attempt: z.int().positive(),
  error: z.string().min(1).nullable(),
  handledAt: z.iso.datetime(),
});

export const logLineSchema = z.object({
  loggedAt: z.iso.datetime(),
  level: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]),
  service: serviceNameSchema,
  message: z.string(),
});

export const orderTraceSchema = z.object({
  order: orderSummarySchema,
  messages: z.array(kafkaMessageSchema),
  handlings: z.array(eventHandlingSchema),
  logs: z.array(logLineSchema),
});

export const consumerGroupSchema = z.object({
  id: z.string().min(1),
  p95ProcessingMs: z.number().nonnegative().nullable(),
  partitions: z.array(
    z.object({
      partition: countSchema,
      committedOffset: offsetSchema.nullable(),
      lag: countSchema,
    }),
  ),
  lagHistory: z.array(z.object({ at: z.iso.datetime(), lag: countSchema })),
});

export const topicSchema = z.object({
  name: z.string().min(1),
  messagesPerMinute: z.number().nonnegative().nullable(),
  partitions: z.array(
    z.object({ partition: countSchema, endOffset: offsetSchema }),
  ),
  groups: z.array(consumerGroupSchema),
});

export const topicsSchema = z.array(topicSchema);

export const topicStreamSchemas = {
  "topics.state": topicsSchema,
};

export const deadLetterSchema = z
  .object({
    position: positionSchema,
    ...messageLocationShape,
    ...messageContentShape,
    consumerGroup: z.string().min(1),
    error: z.string().min(1),
    attempts: z.int().positive(),
    failedAt: z.iso.datetime(),
    status: z.enum(["pending", "replayed", "discarded"]),
  })
  .refine(hasEventOrRawValue, messageContentMismatch);

export const deadLettersPageSchema = z.object({
  deadLetters: z.array(deadLetterSchema),
  hasMore: z.boolean(),
});

export const MAX_SELECTED_DEAD_LETTERS = 1000;

export const deadLetterSelectionSchema = z.object({
  positions: z.array(positionSchema).min(1).max(MAX_SELECTED_DEAD_LETTERS),
});

export const chaosSettingsSchema = z.object({
  paymentFailureRate: rateSchema,
  paymentDelayMs: countSchema,
  duplicateRate: rateSchema,
  outOfOrderRate: rateSchema,
});

export const calmChaosSettings: z.infer<typeof chaosSettingsSchema> = {
  paymentFailureRate: 0,
  paymentDelayMs: 0,
  duplicateRate: 0,
  outOfOrderRate: 0,
};

export const invariantSchema = z.object({
  name: z.enum([
    "stock-not-negative",
    "every-order-finished",
    "no-double-charge",
  ]),
  violationCount: countSchema,
  checkedAt: z.iso.datetime(),
});

export const chaosRunRequestSchema = z.object({
  orderCount: z.int().min(1).max(1000),
});

export const chaosRunSchema = z.object({
  id: z.uuid(),
  startedAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  orderCount: countSchema,
  createdCount: countSchema,
  finishedCount: countSchema,
});

export const chaosStateSchema = z.object({
  isEnabled: z.boolean(),
  settings: chaosSettingsSchema,
  lastRun: chaosRunSchema.nullable(),
  invariants: z.array(invariantSchema),
});

export type Operator = z.infer<typeof operatorSchema>;
export type ServiceState = z.infer<typeof serviceStateSchema>;
export type KafkaMessage = z.infer<typeof kafkaMessageSchema>;
export type KafkaMessagesPage = z.infer<typeof kafkaMessagesPageSchema>;
export type KafkaMessageFilters = z.infer<typeof kafkaMessageFiltersSchema>;
export type PageCursor = z.infer<typeof pageCursorSchema>;
export type OrderSummary = z.infer<typeof orderSummarySchema>;
export type OrderSummariesPage = z.infer<typeof orderSummariesPageSchema>;
export type EventHandling = z.infer<typeof eventHandlingSchema>;
export type LogLine = z.infer<typeof logLineSchema>;
export type OrderTrace = z.infer<typeof orderTraceSchema>;
export type ConsumerGroup = z.infer<typeof consumerGroupSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type DeadLetter = z.infer<typeof deadLetterSchema>;
export type DeadLettersPage = z.infer<typeof deadLettersPageSchema>;
export type DeadLetterSelection = z.infer<typeof deadLetterSelectionSchema>;
export type ChaosSettings = z.infer<typeof chaosSettingsSchema>;
export type Invariant = z.infer<typeof invariantSchema>;
export type ChaosRunRequest = z.infer<typeof chaosRunRequestSchema>;
export type ChaosRun = z.infer<typeof chaosRunSchema>;
export type ChaosState = z.infer<typeof chaosStateSchema>;
