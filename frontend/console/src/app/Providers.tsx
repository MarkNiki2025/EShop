"use client";

import { createQueryClient } from "@eshop/shared/frontend";
import { QueryClientProvider } from "@tanstack/react-query";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { type ReactNode, useState } from "react";
import { MocksGate } from "@/app/MocksGate";
import { endSession } from "@/features/auth/model/session";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient(endSession));

  return (
    <QueryClientProvider client={queryClient}>
      <NuqsAdapter>
        <MocksGate>{children}</MocksGate>
      </NuqsAdapter>
    </QueryClientProvider>
  );
}
