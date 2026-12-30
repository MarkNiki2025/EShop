import type { KafkaMessageFilters } from "@eshop/shared/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { connectEventsFeed } from "@/features/events-feed/model/events-feed";

type EventsFeed = {
  isPaused: boolean;
  isLost: boolean;
  togglePause: () => void;
};

export function useEventsFeed(filters: KafkaMessageFilters): EventsFeed {
  const queryClient = useQueryClient();
  const [isPaused, setIsPaused] = useState(false);
  const [isLost, setIsLost] = useState(false);

  useEffect(() => {
    if (isPaused) {
      return;
    }
    return connectEventsFeed({
      queryClient,
      filters,
      onOpen: () => setIsLost(false),
      onLost: () => setIsLost(true),
    });
  }, [queryClient, filters, isPaused]);

  return {
    isPaused,
    isLost: isLost && !isPaused,
    togglePause: () => setIsPaused((wasPaused) => !wasPaused),
  };
}
