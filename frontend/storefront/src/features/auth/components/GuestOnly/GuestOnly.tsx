"use client";

import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useEffect } from "react";
import { profileQueryOptions } from "@/entities/profile/profile.queries";
import { useRouter } from "@/i18n/navigation";

type GuestOnlyProps = {
  returnPath: string;
  children: ReactNode;
};

export function GuestOnly({ returnPath, children }: GuestOnlyProps) {
  const router = useRouter();
  const { data: profile } = useQuery(profileQueryOptions);
  const isSignedIn = Boolean(profile);

  useEffect(() => {
    if (isSignedIn) {
      router.replace(returnPath);
    }
  }, [isSignedIn, returnPath, router]);

  return isSignedIn ? null : children;
}
