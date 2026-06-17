import { NavLink } from "react-router-dom";
import { Home, Search, Compass, BookOpen } from "lucide-react";

const ITEMS = [
  { to: "/", label: "Home", Icon: Home, end: true },
  { to: "/survey/step1", label: "Find", Icon: Compass },
  { to: "/browse", label: "Browse", Icon: Search },
  { to: "/methodology", label: "How", Icon: BookOpen },
] as const;

export function BottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      aria-label="Primary mobile"
    >
      <ul className="mx-auto flex max-w-6xl items-stretch justify-around">
        {ITEMS.map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  "flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium",
                  isActive ? "text-emerald-700" : "text-slate-500",
                ].join(" ")
              }
            >
              <Icon className="h-5 w-5" aria-hidden />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
