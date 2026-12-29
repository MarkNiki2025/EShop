import { type ApiErrorCode, apiErrorSchema } from "@eshop/shared/contracts";
import { isAxiosError } from "axios";

export type ErrorCode = ApiErrorCode | "NETWORK_ERROR" | "UNKNOWN_ERROR";

export function getErrorCode(error: unknown): ErrorCode {
  if (!isAxiosError(error)) {
    return "UNKNOWN_ERROR";
  }
  if (!error.response) {
    return "NETWORK_ERROR";
  }

  const result = apiErrorSchema.safeParse(error.response.data);
  return result.success ? result.data.code : "UNKNOWN_ERROR";
}
