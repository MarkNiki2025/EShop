import {
  type KafkaMessageFilters,
  type KafkaMessagesPage,
  kafkaMessagesPageSchema,
  type PageCursor,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getKafkaMessages(
  filters: KafkaMessageFilters,
  cursor: PageCursor,
): Promise<KafkaMessagesPage> {
  const { data } = await httpClient.get<unknown>("/ops/events", {
    params: { ...filters, ...cursor },
  });
  return kafkaMessagesPageSchema.parse(data);
}

export function getKafkaMessagesStreamUrl(
  filters: KafkaMessageFilters,
): string {
  return httpClient.getUri({ url: "/ops/events/stream", params: filters });
}
