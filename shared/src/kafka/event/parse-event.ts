import { eventEnvelopeSchema } from "@/contracts/envelope.js";
import { type AppEvent, eventSchemas } from "@/contracts/events.js";
import { findPayloadSchema } from "@/contracts/registry.js";
import { BrokenMessageError } from "@/kafka/event/broken-message.error.js";
import { upgradeToCurrentVersion } from "@/kafka/event/upgrade-event.js";

export function parseMessage(value: Buffer | null): AppEvent {
  try {
    const event = parseEvent(JSON.parse(value?.toString() ?? ""));
    return upgradeToCurrentVersion(event);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new BrokenMessageError(message, { cause: error });
  }
}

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
