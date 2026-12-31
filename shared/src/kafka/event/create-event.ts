import { randomUUID } from "node:crypto";
import {
  type AppEvent,
  currentVersions,
  type EventPayload,
  type EventType,
  eventSchemas,
} from "@/contracts/events.js";
import { findPayloadSchema } from "@/contracts/registry.js";
import { getCurrentEvent } from "./event-context.js";

interface CreateEventOptions {
  correlationId?: string;
  causationId?: string | null;
}

export function createEvent<Type extends EventType>(
  type: Type,
  payload: EventPayload<Type>,
  options: CreateEventOptions = {},
): AppEvent<Type> {
  const cause = getCurrentEvent();
  const correlationId = options.correlationId ?? cause?.correlationId;
  if (!correlationId) {
    throw new Error(`Event "${type}" needs a correlationId`);
  }

  const version = currentVersions[type];
  const lookup = findPayloadSchema(eventSchemas, type, version);
  if (!lookup.ok) throw new Error(lookup.message);

  return {
    id: randomUUID(),
    type,
    version,
    occurredAt: new Date().toISOString(),
    correlationId,
    causationId: options.causationId ?? cause?.id ?? null,
    payload: lookup.schema.parse(payload) as EventPayload<Type>,
  };
}
