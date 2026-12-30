import { type Customer, customerSchema } from "@eshop/shared/contracts";
import { getErrorCode } from "@/shared/api/error-code";
import { httpClient } from "@/shared/api/http-client";

export async function getProfile(): Promise<Customer | null> {
  try {
    const { data } = await httpClient.get<unknown>("/profile");
    return customerSchema.parse(data);
  } catch (error) {
    if (getErrorCode(error) === "UNAUTHORIZED") {
      return null;
    }
    throw error;
  }
}
