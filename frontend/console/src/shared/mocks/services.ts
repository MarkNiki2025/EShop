import {
  type ServiceName,
  type ServiceState,
  serviceNameSchema,
} from "@eshop/shared/contracts";

const CHECK_INTERVAL_MS = 1_000;

const stoppedServices = new Set<ServiceName>();

export function getMockServices(): ServiceState[] {
  return serviceNameSchema.options.map((name) => ({
    name,
    isReady: !stoppedServices.has(name),
    checkedAt: new Date().toISOString(),
  }));
}

export function hasStoppedMockService(): boolean {
  return stoppedServices.size > 0;
}

export function stopMockService(name: ServiceName): void {
  stoppedServices.add(name);
}

export function startMockService(name: ServiceName): void {
  stoppedServices.delete(name);
}

export function streamMockServices(
  send: (services: ServiceState[]) => void,
): () => void {
  const timer = setInterval(() => send(getMockServices()), CHECK_INTERVAL_MS);
  return () => clearInterval(timer);
}
