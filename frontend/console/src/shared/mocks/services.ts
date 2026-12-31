import type { ServiceName } from "@eshop/shared/contracts";

const stoppedServices = new Set<ServiceName>();

export function hasStoppedMockService(): boolean {
  return stoppedServices.size > 0;
}

export function stopMockService(name: ServiceName): void {
  stoppedServices.add(name);
}

export function startMockService(name: ServiceName): void {
  stoppedServices.delete(name);
}
