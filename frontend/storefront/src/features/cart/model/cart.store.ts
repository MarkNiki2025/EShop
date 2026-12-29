import { createOrderRequestSchema } from "@eshop/shared/contracts";
import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";

const cartItemSchema = createOrderRequestSchema.shape.items.element;
const savedCartSchema = z.object({ items: z.array(cartItemSchema) });

export type CartItem = z.infer<typeof cartItemSchema>;

type CartState = {
  items: CartItem[];
  add: (productId: string, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (productId, quantity = 1) =>
        set(({ items }) => ({
          items: items.some((item) => item.productId === productId)
            ? items.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: item.quantity + quantity }
                  : item,
              )
            : [...items, { productId, quantity }],
        })),
      setQuantity: (productId, quantity) =>
        set(({ items }) => ({
          items: items.map((item) =>
            item.productId === productId ? { ...item, quantity } : item,
          ),
        })),
      remove: (productId) =>
        set(({ items }) => ({
          items: items.filter((item) => item.productId !== productId),
        })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "cart",
      skipHydration: true,
      partialize: ({ items }) => ({ items }),
      merge: (saved, current) => {
        const result = savedCartSchema.safeParse(saved);
        return result.success
          ? { ...current, items: result.data.items }
          : current;
      },
    },
  ),
);
