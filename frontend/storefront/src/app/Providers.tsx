"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { type ReactNode, useState } from "react";
import { MocksGate } from "@/app/MocksGate";
import { endSession } from "@/features/auth/model/session";
import { CartHydration } from "@/features/cart/components/CartHydration/CartHydration";
import { createQueryClient } from "@/shared/api/query-client";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient(endSession));

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="data-theme"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <CartHydration />
        <MocksGate>{children}</MocksGate>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
