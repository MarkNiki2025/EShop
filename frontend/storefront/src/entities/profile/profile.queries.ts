import { queryOptions } from "@tanstack/react-query";
import { getProfile } from "@/entities/profile/profile.api";

const PROFILE_STALE_MS = 5 * 60_000;

export const profileQueryOptions = queryOptions({
  queryKey: ["profile"],
  queryFn: getProfile,
  staleTime: PROFILE_STALE_MS,
});
