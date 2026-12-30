import { randomUUID } from "node:crypto";
import {
  type AppEvent,
  type EventPayload,
  type EventType,
  eventSchemas,
} from "@/contracts/events.js";
import { getCurrentEvent } from "./event-context.js";

const FIRST_VERSION = 1;

interface CreateEventOptions {
  correlationId?: string;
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

  return {
    id: randomUUID(),
    type,
    version: FIRST_VERSION,
    occurredAt: new Date().toISOString(),
    correlationId,
    causationId: cause?.id ?? null,
    payload: eventSchemas[type][FIRST_VERSION].parse(
      payload,
    ) as EventPayload<Type>,
  };
}
