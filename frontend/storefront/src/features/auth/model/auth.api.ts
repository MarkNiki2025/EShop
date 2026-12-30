import {
  type Customer,
  customerSchema,
  type LoginRequest,
  type RegisterRequest,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function login(request: LoginRequest): Promise<Customer> {
  const { data } = await httpClient.post<unknown>("/auth/login", request);
  return customerSchema.parse(data);
}

export async function register(request: RegisterRequest): Promise<Customer> {
  const { data } = await httpClient.post<unknown>("/auth/register", request);
  return customerSchema.parse(data);
}

export async function logout(): Promise<void> {
  await httpClient.post("/auth/logout");
}
