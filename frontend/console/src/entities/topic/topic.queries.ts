import { queryOptions } from "@tanstack/react-query";
import { getTopics } from "@/entities/topic/topic.api";

export const topicsQueryOptions = queryOptions({
  queryKey: ["topics"],
  queryFn: getTopics,
});
