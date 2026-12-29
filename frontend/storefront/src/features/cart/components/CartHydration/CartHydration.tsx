"use client";

import { useEffect } from "react";
import { useCartStore } from "@/features/cart/model/cart.store";

export function CartHydration() {
  useEffect(() => {
    const { persist } = useCartStore;
    const loadSavedCart = async () => {
      await persist.rehydrate();
      if (!persist.hasHydrated()) {
        persist.clearStorage();
        await persist.rehydrate();
      }
    };
    const handleStorage = ({ key }: StorageEvent) => {
      if (key === persist.getOptions().name) {
        void loadSavedCart();
      }
    };

    void loadSavedCart();
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return null;
}
