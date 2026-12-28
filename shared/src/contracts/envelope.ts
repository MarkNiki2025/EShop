import { z } from "zod";

/** Wrapper shared by every Kafka event. The payload is validated separately, by type + version. */
export const eventEnvelopeSchema = z.object({
  /** Created once with the event. Retries and republishing keep it, so consumers can drop duplicates. */
  id: z.uuid(),
  type: z.string().min(1),
  version: z.int().positive(),
  /** When the event happened, in UTC. Never use it for ordering. */
  occurredAt: z.iso.datetime(),
  /** Same value for the whole chain. Can come from an HTTP header, so it is not always a UUID. */
  correlationId: z.string().min(1),
  /** `id` of the event that caused this one; null for the first event in a chain. */
  causationId: z.uuid().nullable(),
  payload: z.record(z.string(), z.unknown()),
});

export type EventEnvelope = z.infer<typeof eventEnvelopeSchema>;
