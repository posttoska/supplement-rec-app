import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeMyPassword,
  getMe,
  listMyRecommendations,
  updateMyEmail,
} from "@/lib/api/account";
import { useAuthStore } from "@/lib/stores/auth";
import type { UpdateProfileRequest } from "@/lib/schemas";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    retry: false,
  });
}

export function useUpdateEmail() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: UpdateProfileRequest) => updateMyEmail(req),
    onSuccess: (user) => {
      if (token) setAuth(token, user);
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (req: { current_password: string; new_password: string }) =>
      changeMyPassword(req),
  });
}

export function useMyRecommendations() {
  return useQuery({
    queryKey: ["my-recommendations"],
    queryFn: listMyRecommendations,
    retry: false,
  });
}
