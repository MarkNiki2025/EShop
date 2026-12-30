"use client";

import type { ChaosSettings } from "@eshop/shared/contracts";
import { Button, Form, TextField } from "@eshop/shared/frontend";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { saveChaosSettings } from "@/entities/chaos/chaos.api";
import { chaosQueryOptions } from "@/entities/chaos/chaos.queries";
import {
  type ChaosFormValues,
  chaosFormSchema,
  toChaosSettings,
  toFormValues,
} from "@/features/chaos/model/chaos-form";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./ChaosSettingsForm.module.scss";

const PERCENT_ERROR = "Ціле число від 0 до 100";

const FIELDS: { name: keyof ChaosFormValues; label: string; error: string }[] =
  [
    {
      name: "paymentFailurePercent",
      label: "Невдалі оплати, %",
      error: PERCENT_ERROR,
    },
    {
      name: "paymentDelayMs",
      label: "Затримка оплати, мс",
      error: "Ціле число від 0",
    },
    {
      name: "duplicatePercent",
      label: "Дублікати подій, %",
      error: PERCENT_ERROR,
    },
    {
      name: "outOfOrderPercent",
      label: "Події не по порядку, %",
      error: PERCENT_ERROR,
    },
  ];

export function ChaosSettingsForm({ settings }: { settings: ChaosSettings }) {
  const queryClient = useQueryClient();
  const { mutateAsync: save, error } = useMutation({
    mutationFn: saveChaosSettings,
    onSuccess: () => queryClient.invalidateQueries(chaosQueryOptions),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ChaosFormValues>({
    resolver: zodResolver(chaosFormSchema),
    defaultValues: toFormValues(settings),
  });

  const submit = async (values: ChaosFormValues): Promise<void> => {
    await save(toChaosSettings(values)).then(
      () => reset(values),
      () => undefined,
    );
  };

  return (
    <Form
      errorMessage={error && getErrorMessage(error)}
      onSubmit={handleSubmit(submit)}
    >
      {FIELDS.map(({ name, label, error: fieldError }) => (
        <TextField
          key={name}
          type="number"
          min={0}
          label={label}
          error={errors[name] && fieldError}
          {...register(name, { valueAsNumber: true })}
        />
      ))}
      <p role="status" className={styles.hint} data-changed={isDirty}>
        {isDirty ? "Є незастосовані зміни" : "Ці налаштування діють зараз"}
      </p>
      <Button type="submit" disabled={!isDirty || isSubmitting}>
        {isSubmitting ? "Застосовуємо…" : "Застосувати"}
      </Button>
    </Form>
  );
}
