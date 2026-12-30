"use client";

import { useQuery } from "@tanstack/react-query";
import { QueryError } from "@/components/QueryError/QueryError";
import { chaosQueryOptions } from "@/entities/chaos/chaos.queries";
import { ChaosRunPanel } from "@/features/chaos/components/ChaosRunPanel/ChaosRunPanel";
import { ChaosSettingsForm } from "@/features/chaos/components/ChaosSettingsForm/ChaosSettingsForm";
import { InvariantList } from "@/features/chaos/components/InvariantList/InvariantList";
import { ServiceSwitches } from "@/features/chaos/components/ServiceSwitches/ServiceSwitches";
import styles from "./ChaosScreen.module.scss";

export function ChaosScreen() {
  const {
    data: chaos,
    error,
    isFetching,
    refetch,
  } = useQuery(chaosQueryOptions);

  return (
    <>
      <h1>Хаос</h1>
      {error && (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      )}
      {!chaos && !error && <p>Завантаження…</p>}
      {chaos && !chaos.isEnabled && (
        <p>
          Хаос вимкнено. Щоб увімкнути, запустіть сервіси з CHAOS_ENABLED=true.
        </p>
      )}
      {chaos?.isEnabled && (
        <div className={styles.panels}>
          <div className={styles.column}>
            <section className={styles.panel}>
              <h2>Навмисні поломки</h2>
              <ChaosSettingsForm settings={chaos.settings} />
            </section>
          </div>
          <div className={styles.column}>
            <section className={styles.panel}>
              <h2>Запуск замовлень</h2>
              <ChaosRunPanel lastRun={chaos.lastRun} />
            </section>
            <section className={styles.panel}>
              <h2>Перевірки</h2>
              <InvariantList invariants={chaos.invariants} />
            </section>
            <section className={styles.panel}>
              <h2>Сервіси</h2>
              <ServiceSwitches />
            </section>
          </div>
        </div>
      )}
    </>
  );
}
