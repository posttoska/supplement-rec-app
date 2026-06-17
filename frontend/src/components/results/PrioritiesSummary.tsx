import type { UserProfile } from "@/lib/schemas";
import { ShieldCheck, FlaskConical, Wallet, Award } from "lucide-react";

type Props = {
  profile: UserProfile;
};

const ITEMS = [
  { key: "safety" as const, label: "Safety", Icon: ShieldCheck },
  { key: "evidence" as const, label: "Evidence", Icon: FlaskConical },
  { key: "value" as const, label: "Value", Icon: Wallet },
  { key: "brand" as const, label: "Brand", Icon: Award },
];

/** Echo the user's slider settings so they know how rankings were weighted. */
export function PrioritiesSummary({ profile }: Props) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 className="text-sm font-semibold text-slate-900">
        Ranked for what matters to you
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        Goal:{" "}
        <span className="font-medium text-slate-700">
          {profile.primary_goal.replace(/_/g, " ")}
        </span>
        {profile.secondary_goals.length > 0 && (
          <>
            {" "}
            · Also:{" "}
            <span className="font-medium text-slate-700">
              {profile.secondary_goals.map((g) => g.replace(/_/g, " ")).join(", ")}
            </span>
          </>
        )}
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ITEMS.map(({ key, label, Icon }) => {
          const value = profile.priorities[key];
          return (
            <li
              key={key}
              className="flex items-center gap-2 rounded-md bg-slate-50 px-2.5 py-1.5"
            >
              <Icon className="h-3.5 w-3.5 text-slate-500" aria-hidden />
              <span className="text-xs text-slate-600">{label}</span>
              <span className="ml-auto font-mono text-xs font-semibold text-emerald-700">
                {value}/5
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
