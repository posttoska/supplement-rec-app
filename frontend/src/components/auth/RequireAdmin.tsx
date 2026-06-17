import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuthStore } from "@/lib/stores/auth";

type Props = {
  children: ReactNode;
};

/**
 * Wraps a route that requires admin role. Unauthenticated users are bounced
 * to /auth/login with a return URL. Authenticated non-admins are bounced to
 * the home page (which is what the API's 403 looks like at the UI level).
 */
export function RequireAdmin({ children }: Props) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!user) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth/login?return=${returnTo}`} replace />;
  }
  if (!user.is_admin) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
