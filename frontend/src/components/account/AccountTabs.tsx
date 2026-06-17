import { NavLink } from "react-router-dom";
import { User, KeyRound, History } from "lucide-react";

const TABS = [
  { to: "/account", label: "Profile", Icon: User, end: true },
  { to: "/account/change-password", label: "Change password", Icon: KeyRound, end: false },
  { to: "/account/history", label: "History", Icon: History, end: false },
] as const;

export function AccountTabs() {
  return (
    <nav className="flex flex-wrap gap-1 border-b border-slate-200" aria-label="Account">
      {TABS.map(({ to, label, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            [
              "inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition -mb-px",
              isActive
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-600 hover:text-slate-900",
            ].join(" ")
          }
        >
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
