"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import styles from "./NavLinks.module.scss";

const LINKS = [
  { href: "/", label: "catalog" },
  { href: "/orders", label: "orders" },
] as const;

export function NavLinks() {
  const t = useTranslations("common.nav");
  const pathname = usePathname();

  return (
    <nav className={styles.nav}>
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={styles.link}
          aria-current={pathname === href ? "page" : undefined}
        >
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}
