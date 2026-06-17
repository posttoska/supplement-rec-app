import { Navigate, useSearchParams } from "react-router-dom";
import type { ReactNode } from "react";
import { useIsAuthenticated } from "@/lib/stores/auth";

type Props = {
  children: ReactNode;
};

/**
 * Wraps a route that should only be visible to logged-out users (login,
 * signup, auth gate). Authenticated users are redirected to the `return`
 * query param, or to "/" if none.
 */
export function UnauthOnly({ children }: Props) {
  const isAuthed = useIsAuthenticated();
  const [searchParams] = useSearchParams();

  if (isAuthed) {
    const returnTo = searchParams.get("return") || "/";
    return <Navigate to={returnTo} replace />;
  }

  return <>{children}</>;
}
