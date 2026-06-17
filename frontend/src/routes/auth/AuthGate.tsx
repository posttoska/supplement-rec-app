import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Save, TrendingUp, Bell, ShieldCheck, LogIn, UserPlus, DoorOpen } from "lucide-react";

import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";

/**
 * Post-compute interstitial (IMG6). Shows after GET /v1/recommendations/{id}
 * returns 401 with a `results_preview` payload. Three actions:
 *   1. Log in   → /auth/login?return=<original results URL>
 *   2. Sign up  → /auth/signup?return=<original results URL>
 *   3. Exit     → /exit  (recommendation stays saved server-side)
 */
export default function AuthGate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("return");
  const previewGoal = searchParams.get("preview_goal");
  const previewCount = searchParams.get("preview_count");

  const loginHref = returnTo
    ? `/auth/login?return=${encodeURIComponent(returnTo)}`
    : "/auth/login";
  const signupHref = returnTo
    ? `/auth/signup?return=${encodeURIComponent(returnTo)}`
    : "/auth/signup";

  return (
    <AuthCard
      title="Create an account to view your results"
      subtitle="Your recommendations are ready. Sign in to see them — your survey stays saved either way."
    >
      {/* Preview chip */}
      {previewCount && (
        <div className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          <ShieldCheck className="mr-1.5 inline h-4 w-4" aria-hidden />
          {previewCount} products matched your{" "}
          <span className="font-semibold">
            {previewGoal?.replace(/_/g, " ") ?? "goal"}
          </span>{" "}
          search.
        </div>
      )}

      {/* Value bullets */}
      <ul className="space-y-3">
        <ValueBullet
          Icon={Save}
          title="Save your results"
          body="Come back any time. We keep your recommendations linked to your account."
        />
        <ValueBullet
          Icon={TrendingUp}
          title="Track score changes"
          body="When new evidence drops, your matches update automatically."
        />
        <ValueBullet
          Icon={Bell}
          title="Get evidence updates"
          body="Optional weekly notes on products you care about — no spam."
        />
      </ul>

      <div className="mt-7 space-y-2">
        <Link to={signupHref}>
          <Button size="lg" className="w-full">
            <UserPlus className="h-4 w-4" aria-hidden />
            Create an account
          </Button>
        </Link>
        <Link to={loginHref}>
          <Button size="lg" variant="secondary" className="w-full">
            <LogIn className="h-4 w-4" aria-hidden />
            I already have an account
          </Button>
        </Link>
        <Button
          size="lg"
          variant="ghost"
          className="w-full"
          onClick={() => navigate("/exit")}
        >
          <DoorOpen className="h-4 w-4" aria-hidden />
          Skip for now
        </Button>
      </div>
    </AuthCard>
  );
}

function ValueBullet({
  Icon,
  title,
  body,
}: {
  Icon: typeof Save;
  title: string;
  body: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="text-sm text-slate-600">{body}</p>
      </div>
    </li>
  );
}
