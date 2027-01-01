"use client";

import { createQueryClient } from "@eshop/shared/frontend";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { type ReactNode, useState } from "react";
import { MocksGate } from "@/app/MocksGate";
import { endSession } from "@/features/auth/model/session";
import { CartHydration } from "@/features/cart/components/CartHydration/CartHydration";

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
        <NuqsAdapter>
          <MocksGate>{children}</MocksGate>
        </NuqsAdapter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
