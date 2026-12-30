import { createHttpClient } from "@eshop/shared/frontend";

export const httpClient = createHttpClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  refreshPath: "/ops/auth/refresh",
});
