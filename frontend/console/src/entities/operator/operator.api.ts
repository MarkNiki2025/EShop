import { type Operator, operatorSchema } from "@eshop/shared/contracts";
import { getErrorCode } from "@eshop/shared/frontend";
import { httpClient } from "@/shared/api/http-client";

export async function getOperator(): Promise<Operator | null> {
  try {
    const { data } = await httpClient.get<unknown>("/ops/profile");
    return operatorSchema.parse(data);
  } catch (error) {
    if (getErrorCode(error) === "UNAUTHORIZED") {
      return null;
    }
    throw error;
  }
}
