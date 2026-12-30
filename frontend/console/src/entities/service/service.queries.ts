import { queryOptions } from "@tanstack/react-query";
import { getServices } from "@/entities/service/service.api";

export const servicesQueryOptions = queryOptions({
  queryKey: ["services"],
  queryFn: getServices,
});
