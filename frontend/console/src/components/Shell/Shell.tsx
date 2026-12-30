import type { ReactNode } from "react";
import { OperatorMenu } from "@/components/Shell/OperatorMenu/OperatorMenu";
import { SideMenu } from "@/components/Shell/SideMenu/SideMenu";
import { ServicesStatus } from "@/features/services-status/components/ServicesStatus/ServicesStatus";
import styles from "./Shell.module.scss";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <SideMenu />
      <div className={styles.content}>
        <header className={styles.header}>
          <ServicesStatus />
          <OperatorMenu />
        </header>
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
