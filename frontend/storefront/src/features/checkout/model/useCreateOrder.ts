import type { CreateOrderRequest } from "@eshop/shared/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createOrder } from "@/entities/order/order.api";
import { productKeys } from "@/entities/product/product.queries";
import { useCartStore } from "@/features/cart/model/cart.store";
import {
  finishAttempt,
  getIdempotencyKey,
} from "@/features/checkout/model/checkout.attempt";
import { useRouter } from "@/i18n/navigation";

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const clearCart = useCartStore((state) => state.clear);

  return useMutation({
    mutationFn: async (request: CreateOrderRequest) =>
      createOrder(request, await getIdempotencyKey(request)),
    onSuccess: ({ orderId }) => {
      finishAttempt();
      clearCart();
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
      router.replace(`/orders/${orderId}`);
    },
  });
}
