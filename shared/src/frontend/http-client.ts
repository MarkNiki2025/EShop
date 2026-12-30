import axios, { type AxiosInstance } from "axios";
import { createAuthRefresh } from "axios-auth-refresh";
import { getErrorCode } from "./error-code";

type HttpClientOptions = {
  baseURL: string | undefined;
  refreshPath: string;
};

export function createHttpClient({
  baseURL,
  refreshPath,
}: HttpClientOptions): AxiosInstance {
  const config = { baseURL, timeout: 10_000, withCredentials: true };
  const httpClient = axios.create(config);
  const refreshClient = axios.create(config);

  const refreshAccessToken = async (): Promise<void> => {
    await refreshClient.post(refreshPath).catch(() => undefined);
  };

  createAuthRefresh(httpClient, refreshAccessToken, {
    shouldRefresh: (error) => getErrorCode(error) === "UNAUTHORIZED",
    deduplicateRefresh: false,
  });
  return httpClient;
}
