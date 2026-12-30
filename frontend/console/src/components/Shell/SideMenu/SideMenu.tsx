"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SECTIONS } from "@/components/Shell/sections";
import styles from "./SideMenu.module.scss";

export function SideMenu() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const isCurrent = (path: string): boolean =>
    pathname === path || pathname.startsWith(`${path}/`);

  return (
    <div className={styles.menu}>
      <div className={styles.heading}>
        <Link href="/events" className={styles.brand}>
          EShop консоль
        </Link>
        <button
          type="button"
          className={styles.toggle}
          aria-label={isOpen ? "Закрити меню" : "Відкрити меню"}
          aria-expanded={isOpen}
          aria-controls="sections"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      <nav
        id="sections"
        aria-label="Розділи"
        className={styles.sections}
        data-open={isOpen}
      >
        {SECTIONS.map(({ path, label, icon: Icon }) => (
          <Link
            key={path}
            href={path}
            className={styles.link}
            aria-current={isCurrent(path) ? "page" : undefined}
            onClick={() => setIsOpen(false)}
          >
            <Icon size={20} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
