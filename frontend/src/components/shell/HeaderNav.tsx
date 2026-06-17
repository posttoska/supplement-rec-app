import { Link, NavLink } from "react-router-dom";
import { Sparkles, LogOut, UserCircle, ShieldCheck } from "lucide-react";
import { useAuthStore } from "@/lib/stores/auth";
import { useLogout } from "@/lib/hooks/useAuth";

const NAV_LINKS = [
  { to: "/browse", label: "Browse" },
  { to: "/categories", label: "Categories" },
  { to: "/methodology", label: "Methodology" },
  { to: "/about", label: "About" },
  { to: "/faq", label: "FAQ" },
] as const;

export function HeaderNav() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 text-slate-900 hover:text-emerald-700"
        >
          <Sparkles className="h-5 w-5 text-emerald-600" aria-hidden />
          <span className="font-semibold tracking-tight">supplement-rec</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                [
                  "rounded-md px-3 py-1.5 text-sm font-medium transition",
                  isActive
                    ? "bg-slate-100 text-slate-900"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                ].join(" ")
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              {user.is_admin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-100"
                  title="Administrator panel"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              <Link
                to="/account"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                title={user.email}
              >
                <UserCircle className="h-5 w-5" aria-hidden />
                <span className="hidden max-w-[140px] truncate sm:inline">
                  {user.email}
                </span>
              </Link>
              <button
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                title="Log out"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <Link
              to="/auth/login"
              className="hidden rounded-md px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 sm:block"
            >
              Log in
            </Link>
          )}
          <Link
            to="/survey/step1"
            className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            Find my supplement
          </Link>
        </div>
      </div>
    </header>
  );
}
