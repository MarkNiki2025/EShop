import { useMutation, useQueryClient } from "@tanstack/react-query";
import { register } from "@/features/auth/model/auth.api";
import { startSession } from "@/features/auth/model/session";

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: register,
    onSuccess: (customer) => startSession(queryClient, customer),
  });
}
