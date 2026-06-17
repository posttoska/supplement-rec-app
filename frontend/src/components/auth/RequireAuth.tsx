import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useIsAuthenticated } from "@/lib/stores/auth";

type Props = {
  children: ReactNode;
};

/**
 * Wraps a route that requires authentication. Unauthenticated users are
 * redirected to /auth/login with `?return=` set to the original path so
 * they bounce back after logging in.
 */
export function RequireAuth({ children }: Props) {
  const isAuthed = useIsAuthenticated();
  const location = useLocation();

  if (!isAuthed) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth/login?return=${returnTo}`} replace />;
  }

  return <>{children}</>;
}
