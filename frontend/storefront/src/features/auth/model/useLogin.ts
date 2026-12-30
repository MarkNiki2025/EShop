import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login } from "@/features/auth/model/auth.api";
import { startSession } from "@/features/auth/model/session";

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: login,
    onSuccess: (customer) => startSession(queryClient, customer),
  });
}
