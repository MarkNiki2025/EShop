"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect } from "react";
import { QueryError } from "@/components/QueryError/QueryError";
import { profileQueryOptions } from "@/entities/profile/profile.queries";
import { usePathname, useRouter } from "@/i18n/navigation";
import styles from "./RequireAuth.module.scss";

export function RequireAuth({ children }: { children: ReactNode }) {
  const t = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const {
    data: profile,
    error,
    isFetching,
    refetch,
  } = useQuery(profileQueryOptions);
  const isGuest = profile === null;

  useEffect(() => {
    if (isGuest) {
      router.replace({ pathname: "/login", query: { next: pathname } });
    }
  }, [isGuest, pathname, router]);

  if (profile) {
    return children;
  }

  return (
    <main className={styles.page}>
      {error ? (
        <QueryError error={error} isRetrying={isFetching} onRetry={refetch} />
      ) : (
        <p>{t("loading")}</p>
      )}
    </main>
  );
}
