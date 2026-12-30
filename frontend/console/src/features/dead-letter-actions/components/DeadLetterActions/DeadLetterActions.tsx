"use client";

import { Button } from "@eshop/shared/frontend";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog/ConfirmDialog";
import { deadLettersQueryOptions } from "@/entities/dead-letter/dead-letter.queries";
import {
  type DeadLetterAction,
  DISCARD_ACTION,
  REPLAY_ACTION,
} from "@/features/dead-letter-actions/model/dead-letter-actions";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./DeadLetterActions.module.scss";

type DeadLetterActionsProps = {
  positions: number[];
  onDone: () => void;
};

export function DeadLetterActions({
  positions,
  onDone,
}: DeadLetterActionsProps) {
  const queryClient = useQueryClient();
  const [action, setAction] = useState<DeadLetterAction | null>(null);
  const {
    mutate: runAction,
    error,
    isPending,
    reset,
  } = useMutation({
    mutationFn: ({ send }: DeadLetterAction) => send({ positions }),
    onSuccess: () => {
      setAction(null);
      onDone();
      return queryClient.invalidateQueries(deadLettersQueryOptions);
    },
  });

  const closeDialog = (): void => {
    setAction(null);
    reset();
  };

  return (
    <div className={styles.actions}>
      <p role="status">Вибрано: {positions.length}</p>
      {[REPLAY_ACTION, DISCARD_ACTION].map((item) => (
        <Button
          key={item.label}
          variant={item === REPLAY_ACTION ? "primary" : "soft"}
          disabled={positions.length === 0 || isPending}
          onClick={() => setAction(item)}
        >
          {item.label}
        </Button>
      ))}
      {action && (
        <ConfirmDialog
          title={`${action.label} повідомлення: ${positions.length}?`}
          description={action.description}
          confirmLabel={action.label}
          errorMessage={error && getErrorMessage(error)}
          isPending={isPending}
          onConfirm={() => runAction(action)}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
