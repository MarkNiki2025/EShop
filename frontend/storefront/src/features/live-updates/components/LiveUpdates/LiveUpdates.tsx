"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import {
  createCacheHandlers,
  refetchLiveData,
} from "@/features/live-updates/model/live-updates.cache";
import { connectLiveUpdates } from "@/features/live-updates/model/live-updates.connection";
import styles from "./LiveUpdates.module.scss";

export function LiveUpdates() {
  const t = useTranslations("common");
  const queryClient = useQueryClient();
  const [isLost, setIsLost] = useState(false);

  useEffect(
    () =>
      connectLiveUpdates({
        url: `${process.env.NEXT_PUBLIC_API_URL}/live-updates`,
        handlers: createCacheHandlers(queryClient),
        onOpen: () => {
          setIsLost(false);
          void refetchLiveData(queryClient);
        },
        onLost: () => setIsLost(true),
      }),
    [queryClient],
  );

  return (
    <div role="status">
      {isLost && <p className={styles.lost}>{t("connectionLost")}</p>}
    </div>
  );
}
