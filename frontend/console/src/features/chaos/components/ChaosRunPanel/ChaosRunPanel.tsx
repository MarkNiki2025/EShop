"use client";

import {
  type ChaosRun,
  type ChaosRunRequest,
  chaosRunRequestSchema,
} from "@eshop/shared/contracts";
import { Button, Form, TextField } from "@eshop/shared/frontend";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { startChaosRun } from "@/entities/chaos/chaos.api";
import { chaosQueryOptions } from "@/entities/chaos/chaos.queries";
import { getErrorMessage } from "@/shared/api/error-message";
import { formatTime } from "@/shared/lib/format-time";
import styles from "./ChaosRunPanel.module.scss";

const DEFAULT_ORDER_COUNT = 500;

function RunProgress({ run }: { run: ChaosRun }) {
  const { startedAt, finishedAt, orderCount, createdCount, finishedCount } =
    run;

  return (
    <div className={styles.run}>
      <p role="status">
        {finishedAt
          ? `Завершено ${formatTime(finishedAt)}`
          : `Триває з ${formatTime(startedAt)}`}
      </p>
      <progress
        aria-label="Завершені замовлення"
        value={finishedCount}
        max={orderCount}
      />
      <p className={styles.numbers}>
        Створено {createdCount} із {orderCount}, завершено {finishedCount}
      </p>
    </div>
  );
}

type ChaosRunPanelProps = { lastRun: ChaosRun | null; hasStuckOrders: boolean };

export function ChaosRunPanel({ lastRun, hasStuckOrders }: ChaosRunPanelProps) {
  const queryClient = useQueryClient();
  const isRunning = lastRun?.finishedAt === null && !hasStuckOrders;
  const { mutateAsync: startRun, error } = useMutation({
    mutationFn: startChaosRun,
    onSuccess: () => queryClient.invalidateQueries(chaosQueryOptions),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChaosRunRequest>({
    resolver: zodResolver(chaosRunRequestSchema),
    defaultValues: { orderCount: DEFAULT_ORDER_COUNT },
  });

  const submit = async (request: ChaosRunRequest): Promise<void> => {
    await startRun(request).catch(() => undefined);
  };

  return (
    <>
      <Form
        errorMessage={error && getErrorMessage(error)}
        onSubmit={handleSubmit(submit)}
      >
        <TextField
          type="number"
          min={1}
          max={1000}
          label="Скільки замовлень створити"
          error={errors.orderCount && "Ціле число від 1 до 1000"}
          {...register("orderCount", { valueAsNumber: true })}
        />
        <Button type="submit" disabled={isRunning || isSubmitting}>
          {isRunning ? "Замовлення обробляються…" : "Запустити замовлення"}
        </Button>
      </Form>
      {lastRun && <RunProgress run={lastRun} />}
    </>
  );
}
