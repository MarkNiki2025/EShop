import { AsyncLocalStorage } from "node:async_hooks";
import type { AppEvent } from "@/contracts/events.js";

const currentEvent = new AsyncLocalStorage<AppEvent>();

export function getCurrentEvent(): AppEvent | undefined {
  return currentEvent.getStore();
}

export function runWithEvent<Result>(
  event: AppEvent,
  action: () => Promise<Result>,
): Promise<Result> {
  return currentEvent.run(event, action);
}

export function getEventLogFields(): Record<string, string> {
  const event = getCurrentEvent();
  if (!event) return {};
  const { correlationId, id, type } = event;
  return { correlationId, eventId: id, eventType: type };
}
