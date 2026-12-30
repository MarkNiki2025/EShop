import { type ServiceState, serviceNameSchema } from "@eshop/shared/contracts";

const PHASE_MS = 15_000;
const CHECK_INTERVAL_MS = 1_000;

let activeTimer: ReturnType<typeof setInterval> | undefined;

export function getMockServices(): ServiceState[] {
  const isPaymentsReady = Math.floor(Date.now() / PHASE_MS) % 2 === 0;
  return serviceNameSchema.options.map((name) => ({
    name,
    isReady: name !== "payments" || isPaymentsReady,
    checkedAt: new Date().toISOString(),
  }));
}

export function streamMockServices(
  send: (services: ServiceState[]) => void,
): void {
  stopMockServicesStream();
  activeTimer = setInterval(() => send(getMockServices()), CHECK_INTERVAL_MS);
}

export function stopMockServicesStream(): void {
  clearInterval(activeTimer);
}
