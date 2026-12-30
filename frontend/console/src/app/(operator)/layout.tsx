import type { ReactNode } from "react";
import { Shell } from "@/components/Shell/Shell";
import { RequireOperator } from "@/features/auth/components/RequireOperator/RequireOperator";

export default function OperatorLayout({ children }: { children: ReactNode }) {
  return (
    <RequireOperator>
      <Shell>{children}</Shell>
    </RequireOperator>
  );
}
