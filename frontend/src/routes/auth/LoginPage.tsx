import { Link, useSearchParams } from "react-router-dom";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthForm } from "@/components/auth/AuthForm";

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("return");
  const signupHref = returnTo
    ? `/auth/signup?return=${encodeURIComponent(returnTo)}`
    : "/auth/signup";

  return (
    <AuthCard
      title="Log in"
      subtitle="Welcome back."
      footer={
        <>
          No account yet?{" "}
          <Link
            to={signupHref}
            className="font-medium text-emerald-700 underline hover:text-emerald-800"
          >
            Create one
          </Link>
          .
        </>
      }
    >
      <AuthForm mode="login" />
    </AuthCard>
  );
}
