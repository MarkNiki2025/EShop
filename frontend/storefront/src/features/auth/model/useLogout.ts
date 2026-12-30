import { useMutation, useQueryClient } from "@tanstack/react-query";
import { logout } from "@/features/auth/model/auth.api";
import { endSession } from "@/features/auth/model/session";

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => endSession(queryClient),
  });
}
