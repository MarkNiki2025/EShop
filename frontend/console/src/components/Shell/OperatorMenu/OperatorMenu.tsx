"use client";

import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";
import { useLogout } from "@/features/auth/model/useLogout";
import { getErrorMessage } from "@/shared/api/error-message";
import styles from "./OperatorMenu.module.scss";

export function OperatorMenu() {
  const { data: operator } = useQuery(operatorQueryOptions);
  const { mutate: logout, error, isPending } = useLogout();

  return (
    <div className={styles.menu}>
      {error && (
        <span role="alert" className={styles.error}>
          {getErrorMessage(error)}
        </span>
      )}
      <span>{operator?.name}</span>
      <button
        type="button"
        className={styles.logout}
        disabled={isPending}
        onClick={() => logout()}
      >
        <LogOut size={18} aria-hidden />
        Вийти
      </button>
    </div>
  );
}
