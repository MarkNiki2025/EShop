"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { operatorQueryOptions } from "@/entities/operator/operator.queries";

type SignedOutOnlyProps = {
  returnPath: string;
  children: ReactNode;
};

export function SignedOutOnly({ returnPath, children }: SignedOutOnlyProps) {
  const router = useRouter();
  const { data: operator } = useQuery(operatorQueryOptions);
  const isSignedIn = Boolean(operator);

  useEffect(() => {
    if (isSignedIn) {
      router.replace(returnPath);
    }
  }, [isSignedIn, returnPath, router]);

  return isSignedIn ? null : children;
}
