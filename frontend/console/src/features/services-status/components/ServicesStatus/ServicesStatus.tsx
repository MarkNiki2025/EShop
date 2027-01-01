"use client";

import {
  type ServiceState,
  serviceStateStreamSchemas,
} from "@eshop/shared/contracts";
import { useQuery } from "@tanstack/react-query";
import { servicesQueryOptions } from "@/entities/service/service.queries";
import { useLiveQuery } from "@/features/live-query/useLiveQuery";
import styles from "./ServicesStatus.module.scss";

type StatusView = {
  state: "loading" | "ready" | "partial" | "lost";
  text: string;
};

const LIVE_SERVICES = {
  path: "/ops/services/stream",
  schemas: serviceStateStreamSchemas,
  queryKey: servicesQueryOptions.queryKey,
};

const LOST_VIEW: StatusView = {
  state: "lost",
  text: "Немає зв'язку з сервером, відновлюємо",
};

const LOADING_VIEW: StatusView = {
  state: "loading",
  text: "Перевіряємо сервіси…",
};

function describeServices(services: ServiceState[]): StatusView {
  const stoppedNames = services
    .filter(({ isReady }) => !isReady)
    .map(({ name }) => name);
  if (stoppedNames.length === 0) {
    return { state: "ready", text: `Працюють усі сервіси: ${services.length}` };
  }

  const readyCount = services.length - stoppedNames.length;
  return {
    state: "partial",
    text: `Працюють ${readyCount} із ${services.length}. Не готові: ${stoppedNames.join(", ")}`,
  };
}

export function ServicesStatus() {
  const { data: services, isError } = useQuery(servicesQueryOptions);
  const { isLost } = useLiveQuery(LIVE_SERVICES);

  const getView = (): StatusView => {
    if (isLost || isError) {
      return LOST_VIEW;
    }
    return services ? describeServices(services) : LOADING_VIEW;
  };
  const { state, text } = getView();

  return (
    <p role="status" className={styles.status} data-state={state}>
      {text}
    </p>
  );
}
