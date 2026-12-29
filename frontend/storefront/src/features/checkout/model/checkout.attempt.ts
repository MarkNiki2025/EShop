import type { CreateOrderRequest } from "@eshop/shared/contracts";
import { z } from "zod";

const STORAGE_KEY = "checkout-attempt";

const attemptSchema = z.object({
  idempotencyKey: z.uuid(),
  requestHash: z.string(),
});

async function hashRequest(request: CreateOrderRequest) {
  const bytes = new TextEncoder().encode(JSON.stringify(request));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function readSavedAttempt() {
  try {
    return attemptSchema.safeParse(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"),
    ).data;
  } catch {
    return undefined;
  }
}

export async function getIdempotencyKey(request: CreateOrderRequest) {
  const requestHash = await hashRequest(request);
  const saved = readSavedAttempt();
  if (saved?.requestHash === requestHash) {
    return saved.idempotencyKey;
  }

  const idempotencyKey = crypto.randomUUID();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ idempotencyKey, requestHash }),
  );
  return idempotencyKey;
}

export function finishAttempt() {
  localStorage.removeItem(STORAGE_KEY);
}
