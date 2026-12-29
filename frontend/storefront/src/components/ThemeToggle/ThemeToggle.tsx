"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import styles from "./ThemeToggle.module.scss";

export function ThemeToggle() {
  const t = useTranslations("common");
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-label={t("toggleTheme")}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <span className={styles.sun}>☀</span>
      <span className={styles.moon}>☾</span>
    </button>
  );
}
