"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { QueryError } from "@/components/QueryError/QueryError";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";
import styles from "./RequireOperator.module.scss";

export function RequireOperator({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    data: operator,
    error,
    isFetching,
    refetch,
  } = useQuery(operatorQueryOptions);
  const isSignedOut = operator === null;

  useEffect(() => {
    if (isSignedOut) {
      router.replace(
        `/login?next=${encodeURIComponent(pathname + window.location.search)}`,
      );
    }
  }, [isSignedOut, pathname, router]);

  if (operator) {
    return children;
  }

  return (
    <main className={styles.page}>
      {error ? (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      ) : (
        <p>Завантаження…</p>
      )}
    </main>
  );
}
