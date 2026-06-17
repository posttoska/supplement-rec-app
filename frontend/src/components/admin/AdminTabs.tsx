import { NavLink } from "react-router-dom";
import { Users, Package } from "lucide-react";

const TABS = [
  { to: "/admin", label: "Users", Icon: Users, end: true },
  { to: "/admin/products", label: "Products", Icon: Package, end: false },
] as const;

export function AdminTabs() {
  return (
    <nav className="flex flex-wrap gap-1 border-b border-slate-200" aria-label="Admin">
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
