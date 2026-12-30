import { type Topic, topicsSchema } from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getTopics(): Promise<Topic[]> {
  const { data } = await httpClient.get<unknown>("/ops/topics");
  return topicsSchema.parse(data);
}
