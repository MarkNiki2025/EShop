import {
  type DeadLetterSelection,
  type DeadLettersPage,
  deadLettersPageSchema,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getDeadLetters(
  before?: number,
): Promise<DeadLettersPage> {
  const { data } = await httpClient.get<unknown>("/ops/dead-letters", {
    params: { before },
  });
  return deadLettersPageSchema.parse(data);
}

export async function replayDeadLetters(
  selection: DeadLetterSelection,
): Promise<void> {
  await httpClient.post("/ops/dead-letters/replay", selection);
}

export async function discardDeadLetters(
  selection: DeadLetterSelection,
): Promise<void> {
  await httpClient.post("/ops/dead-letters/discard", selection);
}
