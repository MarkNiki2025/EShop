import type { EventEnvelope } from "@/contracts/envelope.js";
import {
  type AppEvent,
  currentVersions,
  type EventType,
} from "@/contracts/events.js";

type Payload = EventEnvelope["payload"];
type PayloadUpgrade = (payload: Payload) => Payload;

const payloadUpgrades: Partial<
  Record<EventType, Record<number, PayloadUpgrade>>
> = {
  OrderCancelled: {
    1: (payload) => ({ ...payload, customer: null }),
  },
  PaymentRequested: {
    1: (payload) => ({ ...payload, isSimulated: false }),
  },
  CreateProduct: {
    1: (payload) => payload,
  },
  ProductChanged: {
    1: (payload) => ({ ...payload, category: "other" }),
  },
};

export function upgradeToCurrentVersion(event: AppEvent): AppEvent {
  const currentVersion = currentVersions[event.type];
  let payload: Payload = event.payload;

  for (let version = event.version; version < currentVersion; version++) {
    const upgrade = payloadUpgrades[event.type]?.[version];
    if (!upgrade) {
      throw new Error(`No upgrade from ${event.type} version ${version}`);
    }
    payload = upgrade(payload);
  }

  return { ...event, version: currentVersion, payload } as AppEvent;
}
