import { eventEnvelopeSchema } from "@/contracts/envelope.js";
import { type AppEvent, eventSchemas } from "@/contracts/events.js";
import { findPayloadSchema } from "@/contracts/registry.js";

export function parseEvent(value: unknown): AppEvent {
  const envelope = eventEnvelopeSchema.parse(value);
  const { type, version } = envelope;
  const lookup = findPayloadSchema(eventSchemas, type, version);

  if (!lookup.ok) {
    throw new Error(lookup.message);
  }

  const payload = lookup.schema.parse(envelope.payload);

  return { ...envelope, payload } as AppEvent;
}
