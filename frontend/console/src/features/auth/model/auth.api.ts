import {
  type LoginRequest,
  type Operator,
  operatorSchema,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function login(request: LoginRequest): Promise<Operator> {
  const { data } = await httpClient.post<unknown>("/ops/auth/login", request);
  return operatorSchema.parse(data);
}

export async function logout(): Promise<void> {
  await httpClient.post("/ops/auth/logout");
}
