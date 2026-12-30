"use client";

import { Button } from "@eshop/shared/frontend";
import { useEffect, useId, useRef } from "react";
import styles from "./ConfirmDialog.module.scss";

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  errorMessage: string | null;
  isPending: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  errorMessage,
  isPending,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <p>{description}</p>
      {errorMessage && (
        <div role="alert" className={styles.error}>
          {errorMessage}
        </div>
      )}
      <div className={styles.actions}>
        <Button variant="soft" onClick={onClose}>
          Скасувати
        </Button>
        <Button disabled={isPending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
