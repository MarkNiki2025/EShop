import {
  type ServiceState,
  serviceStatesSchema,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getServices(): Promise<ServiceState[]> {
  const { data } = await httpClient.get<unknown>("/ops/services");
  return serviceStatesSchema.parse(data);
}
