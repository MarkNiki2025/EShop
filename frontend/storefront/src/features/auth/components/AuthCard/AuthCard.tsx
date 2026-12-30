import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import styles from "./AuthCard.module.scss";

type AuthCardProps = {
  title: string;
  question: string;
  link: { pathname: "/login" | "/register"; label: string; returnPath: string };
  children: ReactNode;
};

export function AuthCard({ title, question, link, children }: AuthCardProps) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1>{title}</h1>
        {children}
        <p className={styles.question}>
          {question}{" "}
          <Link
            href={{ pathname: link.pathname, query: { next: link.returnPath } }}
          >
            {link.label}
          </Link>
        </p>
      </div>
    </main>
  );
}
