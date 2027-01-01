import type { MessageEvent } from "@nestjs/common";
import {
  asyncScheduler,
  endWith,
  ignoreElements,
  interval,
  map,
  merge,
  type Observable,
  takeUntil,
  throttleTime,
} from "rxjs";

const HEARTBEAT_MS = 25_000;
const SIGNAL_INTERVAL_MS = 1_000;

export function keepAlive(
  messages: Observable<MessageEvent>,
): Observable<MessageEvent> {
  const end = messages.pipe(ignoreElements(), endWith(true));
  const heartbeat = interval(HEARTBEAT_MS).pipe(
    map(() => ({ comment: "heartbeat" })),
    takeUntil(end),
  );
  return merge(messages, heartbeat);
}

export function signalChanges(
  changes: Observable<unknown>,
): Observable<MessageEvent> {
  const signals = changes.pipe(
    throttleTime(SIGNAL_INTERVAL_MS, asyncScheduler, {
      leading: true,
      trailing: true,
    }),
    map(() => ({ type: "changed", data: {} })),
  );
  return keepAlive(signals);
}
