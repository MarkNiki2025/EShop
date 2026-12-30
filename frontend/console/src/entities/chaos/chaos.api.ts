import {
  type ChaosRunRequest,
  type ChaosSettings,
  type ChaosState,
  chaosStateSchema,
  type ServiceName,
} from "@eshop/shared/contracts";
import { httpClient } from "@/shared/api/http-client";

export async function getChaos(): Promise<ChaosState> {
  const { data } = await httpClient.get<unknown>("/ops/chaos");
  return chaosStateSchema.parse(data);
}

export async function saveChaosSettings(
  settings: ChaosSettings,
): Promise<void> {
  await httpClient.put("/ops/chaos/settings", settings);
}

export async function startChaosRun(request: ChaosRunRequest): Promise<void> {
  await httpClient.post("/ops/chaos/runs", request);
}

export async function stopService(name: ServiceName): Promise<void> {
  await httpClient.post(`/ops/chaos/services/${name}/stop`);
}

export async function startService(name: ServiceName): Promise<void> {
  await httpClient.post(`/ops/chaos/services/${name}/start`);
}
