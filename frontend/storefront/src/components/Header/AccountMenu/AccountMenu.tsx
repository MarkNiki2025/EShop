"use client";

import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { profileQueryOptions } from "@/entities/profile/profile.queries";
import { useLogout } from "@/features/auth/model/useLogout";
import { Link, usePathname } from "@/i18n/navigation";
import { getErrorCode } from "@/shared/api/error-code";
import styles from "./AccountMenu.module.scss";

const AUTH_PATHS = ["/login", "/register"];

export function AccountMenu() {
  const t = useTranslations();
  const pathname = usePathname();
  const { data: profile } = useQuery(profileQueryOptions);
  const { mutate: logout, isPending, error } = useLogout();

  if (profile === undefined) {
    return null;
  }
  if (profile === null) {
    if (AUTH_PATHS.includes(pathname)) {
      return null;
    }
    return (
      <div className={styles.menu}>
        <Link
          href={{ pathname: "/login", query: { next: pathname } }}
          className={styles.login}
        >
          {t("auth.login.submit")}
        </Link>
      </div>
    );
  }

  const [firstName] = profile.name.split(" ");
  return (
    <>
      <div className={styles.menu}>
        <span className={styles.name}>{firstName}</span>
        <button
          type="button"
          className={styles.logout}
          disabled={isPending}
          onClick={() => logout()}
        >
          <LogOut size={18} />
          {t("auth.logout")}
        </button>
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {t(`errors.${getErrorCode(error)}`)}
        </p>
      )}
    </>
  );
}
