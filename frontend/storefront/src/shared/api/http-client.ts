import axios from "axios";
import { createAuthRefresh } from "axios-auth-refresh";
import { getErrorCode } from "@/shared/api/error-code";

const REQUEST_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 10_000,
  withCredentials: true,
};

const refreshClient = axios.create(REQUEST_CONFIG);

export const httpClient = axios.create(REQUEST_CONFIG);

async function refreshAccessToken(): Promise<void> {
  await refreshClient.post("/auth/refresh").catch(() => undefined);
}

createAuthRefresh(httpClient, refreshAccessToken, {
  shouldRefresh: (error) => getErrorCode(error) === "UNAUTHORIZED",
  deduplicateRefresh: false,
});
