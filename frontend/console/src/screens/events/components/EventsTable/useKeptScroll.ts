import type { KafkaMessage } from "@eshop/shared/contracts";
import { type RefObject, useLayoutEffect, useRef } from "react";

type KeptScrollOptions = {
  viewportRef: RefObject<HTMLElement | null>;
  messages: KafkaMessage[];
  rowHeight: number;
};

export function useKeptScroll({
  viewportRef,
  messages,
  rowHeight,
}: KeptScrollOptions): void {
  const newestPositionRef = useRef<number | undefined>(undefined);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const addedCount = messages.findIndex(
      ({ position }) => position === newestPositionRef.current,
    );
    if (viewport && viewport.scrollTop > 0 && addedCount > 0) {
      viewport.scrollTop += addedCount * rowHeight;
    }
    newestPositionRef.current = messages[0]?.position;
  }, [viewportRef, messages, rowHeight]);
}
