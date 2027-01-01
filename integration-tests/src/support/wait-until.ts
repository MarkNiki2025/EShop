import { setTimeout } from "node:timers/promises";

const POLL_INTERVAL_MS = 100;
const DEFAULT_TIMEOUT_MS = 40_000;

export interface WaitOptions {
  description: string;
  timeoutMs?: number;
}

export async function waitUntil<Value>(
  read: () => Promise<Value | undefined> | Value | undefined,
  { description, timeoutMs = DEFAULT_TIMEOUT_MS }: WaitOptions,
): Promise<Value> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await read();
    if (value !== undefined) return value;
    await setTimeout(POLL_INTERVAL_MS);
  }
  throw new Error(`Waited ${timeoutMs} ms for ${description}`);
}
