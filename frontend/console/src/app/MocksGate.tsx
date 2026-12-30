"use client";

import { type ReactNode, useEffect, useState } from "react";
import { mocksEnabled, startMocks } from "@/shared/mocks/start-mocks";

export function MocksGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!mocksEnabled);

  useEffect(() => {
    if (mocksEnabled) {
      startMocks()
        .catch(console.error)
        .finally(() => setReady(true));
    }
  }, []);

  return ready ? children : null;
}
