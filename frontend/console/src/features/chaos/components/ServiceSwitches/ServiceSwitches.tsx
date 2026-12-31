"use client";

import {
  type ServiceState,
  type StoppableServiceName,
  stoppableServices,
} from "@eshop/shared/contracts";
import { Button } from "@eshop/shared/frontend";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { startService, stopService } from "@/entities/chaos/chaos.api";
import { servicesQueryOptions } from "@/entities/service/service.queries";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./ServiceSwitches.module.scss";

type ServiceSwitch = { name: StoppableServiceName; isReady: boolean };

function findSwitches(services: ServiceState[]): ServiceSwitch[] {
  return stoppableServices.flatMap((name) => {
    const service = services.find((state) => state.name === name);
    return service ? [{ name, isReady: service.isReady }] : [];
  });
}

export function ServiceSwitches() {
  const queryClient = useQueryClient();
  const { data: services = [] } = useQuery(servicesQueryOptions);
  const {
    mutate: switchService,
    error,
    isPending,
    variables,
  } = useMutation({
    mutationFn: ({ name, isReady }: ServiceSwitch) =>
      isReady ? stopService(name) : startService(name),
    onSuccess: () => queryClient.invalidateQueries(servicesQueryOptions),
  });

  return (
    <>
      <ul className={styles.services}>
        {findSwitches(services).map(({ name, isReady }) => (
          <li key={name}>
            <div>
              {name}
              <span data-ready={isReady}>
                {isReady ? "працює" : "зупинено"}
              </span>
            </div>
            <Button
              variant="soft"
              aria-label={`${isReady ? "Зупинити" : "Запустити"} ${name}`}
              disabled={isPending && variables.name === name}
              onClick={() => switchService({ name, isReady })}
            >
              {isReady ? "Зупинити" : "Запустити"}
            </Button>
          </li>
        ))}
      </ul>
      <p className={styles.hint}>
        Зупиняти сервіси можна, коли проєкт запущено через pnpm stack:up.
      </p>
      {error && (
        <p role="alert" className={styles.error}>
          {getErrorMessage(error)}
        </p>
      )}
    </>
  );
}
