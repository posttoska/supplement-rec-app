import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login as loginApi, signup as signupApi, logout as logoutApi } from "@/lib/api/auth";
import { useAuthStore } from "@/lib/stores/auth";
import type { AuthRequest } from "@/lib/schemas";

/**
 * After login/signup we MUST invalidate cached queries. Otherwise stale
 * "auth_required" responses from before authentication will be returned
 * instantly to consumers — sending the user right back to the auth gate even
 * though they just authenticated.
 */
export function useLogin() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: AuthRequest) => loginApi(req),
    onSuccess: (data) => {
      setAuth(data.access_token, data.user);
      queryClient.invalidateQueries();
    },
  });
}

export function useSignup() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: AuthRequest) => signupApi(req),
    onSuccess: (data) => {
      setAuth(data.access_token, data.user);
      queryClient.invalidateQueries();
    },
  });
}

export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => logoutApi(),
    onSettled: () => {
      // Clear local state even if the network call fails — server-side
      // session is already invalidated by the token disappearing.
      clear();
      queryClient.clear();
    },
  });
}
