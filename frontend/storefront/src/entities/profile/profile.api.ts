import { type Customer, customerSchema } from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getProfile(): Promise<Customer> {
  const { data } = await httpClient.get<unknown>("/profile");
  return customerSchema.parse(data);
}
