"use client";

import { liveUpdateSchemas } from "@eshop/shared/contracts";
import { connectEventStream } from "@eshop/shared/frontend";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { profileQueryOptions } from "@/entities/profile/profile.queries";
import {
  createCacheHandlers,
  refetchLiveData,
} from "@/features/live-updates/model/live-updates.cache";
import styles from "./LiveUpdates.module.scss";

export function LiveUpdates() {
  const t = useTranslations("common");
  const queryClient = useQueryClient();
  const [isLost, setIsLost] = useState(false);

  const { data: profile, isPending } = useQuery(profileQueryOptions);
  const customerEmail = profile?.email;

  useEffect(() => {
    if (isPending) {
      return;
    }
    return connectEventStream({
      url: `${process.env.NEXT_PUBLIC_API_URL}/live-updates`,
      schemas: liveUpdateSchemas,
      handlers: createCacheHandlers(queryClient),
      onOpen: () => {
        setIsLost(false);
        void refetchLiveData(queryClient);
      },
      onLost: () => setIsLost(true),
      beforeReconnect: () =>
        queryClient.prefetchQuery({ ...profileQueryOptions, staleTime: 0 }),
    });
  }, [queryClient, isPending, customerEmail]);

  return (
    <div role="status">
      {isLost && <p className={styles.lost}>{t("connectionLost")}</p>}
    </div>
  );
}
