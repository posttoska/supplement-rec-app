import { Link, useSearchParams } from "react-router-dom";
import { AuthCard } from "@/components/auth/AuthCard";
import { SignupForm } from "@/components/auth/SignupForm";

export default function SignupPage() {
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("return");
  const loginHref = returnTo
    ? `/auth/login?return=${encodeURIComponent(returnTo)}`
    : "/auth/login";

  return (
    <AuthCard
      title="Create your account"
      subtitle="Save your survey, track score changes, get evidence updates."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to={loginHref}
            className="font-medium text-emerald-700 underline hover:text-emerald-800"
          >
            Log in
          </Link>
          .
        </>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
