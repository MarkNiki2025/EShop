"use client";

import type { ManagedProduct } from "@eshop/shared/contracts";
import { Button } from "@eshop/shared/frontend";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { changeStock } from "@/entities/product/product.api";
import { productsQueryOptions } from "@/entities/product/product.queries";
import {
  type StockChangeFormValues,
  stockChangeFormSchema,
} from "@/features/product-management/model/product-form";
import { useRequestKey } from "@/features/product-management/model/useRequestKey";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./ChangeStockForm.module.scss";

export function ChangeStockForm({ product }: { product: ManagedProduct }) {
  const { id: productId, name, available } = product;
  const errorId = useId();
  const queryClient = useQueryClient();
  const { getKey, forgetKey } = useRequestKey();
  const { mutateAsync: sendChange, error: requestError } = useMutation({
    mutationFn: changeStock,
    onSuccess: () => queryClient.invalidateQueries(productsQueryOptions),
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<StockChangeFormValues>({
    resolver: zodResolver(stockChangeFormSchema),
  });

  const send = async (change: number): Promise<void> => {
    await sendChange({
      productId,
      change,
      idempotencyKey: getKey({ productId, change }),
    }).then(
      () => {
        forgetKey();
        reset();
      },
      () => undefined,
    );
  };

  const add = handleSubmit(({ amount }) => send(amount));
  const writeOff = handleSubmit(async ({ amount }) => {
    if (amount > available) {
      setError("amount", {
        type: "notEnough",
        message: `На складі лише ${available}`,
      });
      return;
    }
    await send(-amount);
  });

  const fieldError =
    errors.amount?.type === "notEnough"
      ? errors.amount.message
      : errors.amount && "Ціле число від 1 до 100 000";
  const message =
    fieldError ?? (requestError ? getErrorMessage(requestError) : null);

  return (
    <form noValidate className={styles.form} onSubmit={add}>
      <div className={styles.controls}>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          className={styles.amount}
          aria-label={`Кількість, ${name}`}
          aria-invalid={Boolean(errors.amount)}
          aria-describedby={message ? errorId : undefined}
          {...register("amount", { valueAsNumber: true })}
        />
        <Button
          type="submit"
          variant="soft"
          aria-label={`Додати на склад, ${name}`}
          disabled={isSubmitting}
        >
          Додати
        </Button>
        <Button
          variant="soft"
          aria-label={`Списати зі складу, ${name}`}
          disabled={isSubmitting}
          onClick={writeOff}
        >
          Списати
        </Button>
      </div>
      {message && (
        <p id={errorId} role="alert" className={styles.error}>
          {message}
        </p>
      )}
    </form>
  );
}
