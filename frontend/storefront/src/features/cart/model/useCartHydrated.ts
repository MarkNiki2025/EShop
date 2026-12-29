import { useSyncExternalStore } from "react";
import { useCartStore } from "@/features/cart/model/cart.store";

export function useCartHydrated() {
  return useSyncExternalStore(
    (onChange) => useCartStore.persist.onFinishHydration(onChange),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );
}
