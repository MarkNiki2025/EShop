import { eventEnvelopeSchema } from "@/contracts/envelope.js";
import { type AppEvent, eventSchemas } from "@/contracts/events.js";
import { findPayloadSchema } from "@/contracts/registry.js";

export function parseEvent(value: unknown): AppEvent {
  const envelope = eventEnvelopeSchema.parse(value);
  const lookup = findPayloadSchema(
    eventSchemas,
    envelope.type,
    envelope.version,
  );
  if (!lookup.ok) {
    throw new Error(lookup.message);
  }
  return {
    ...envelope,
    payload: lookup.schema.parse(envelope.payload),
  } as AppEvent;
}
