"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import styles from "./LocaleSwitcher.module.scss";

export function LocaleSwitcher() {
  const t = useTranslations("common");
  const currentLocale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  return (
    <fieldset className={styles.group} aria-label={t("language")}>
      {routing.locales.map((locale) => (
        <button
          key={locale}
          type="button"
          className={styles.option}
          aria-pressed={locale === currentLocale}
          disabled={isPending}
          onClick={() =>
            startTransition(() =>
              router.replace(`${pathname}${window.location.search}`, {
                locale,
              }),
            )
          }
        >
          {locale.toUpperCase()}
        </button>
      ))}
    </fieldset>
  );
}
