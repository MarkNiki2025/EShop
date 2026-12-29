import { queryOptions } from "@tanstack/react-query";
import { getProfile } from "@/entities/profile/profile.api";

export const profileQueryOptions = queryOptions({
  queryKey: ["profile"],
  queryFn: getProfile,
});
