import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";

import { SignupRequestSchema, type SignupRequest } from "@/lib/schemas";
import { useSignup } from "@/lib/hooks/useAuth";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";

/**
 * Signup form. Per PPS L1, requires email, password (8-128 chars + 1 uppercase
 * + 1 digit), and a repeating password field that must match.
 * The repeat_password is a client-side check only and is stripped before the
 * POST /v1/auth/signup call.
 */
export function SignupForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("return") || "/";

  const mutation = useSignup();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<SignupRequest>({
    resolver: zodResolver(SignupRequestSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "", repeat_password: "" },
  });

  const onSubmit = (data: SignupRequest) => {
    mutation.mutate(
      { email: data.email, password: data.password },
      {
        onSuccess: () => {
          navigate(returnTo, { replace: true });
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Field
        label="Email"
        htmlFor="email"
        required
        error={errors.email?.message}
      >
        <TextInput
          id="email"
          type="email"
          autoComplete="email"
          autoFocus
          {...register("email")}
          invalid={!!errors.email}
          placeholder="you@example.com"
        />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        required
        helpText="8-128 characters, one uppercase letter, one digit."
        error={errors.password?.message}
      >
        <TextInput
          id="password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
          invalid={!!errors.password}
          placeholder="••••••••"
        />
      </Field>

      <Field
        label="Repeat password"
        htmlFor="repeat_password"
        required
        error={errors.repeat_password?.message}
      >
        <TextInput
          id="repeat_password"
          type="password"
          autoComplete="new-password"
          {...register("repeat_password")}
          invalid={!!errors.repeat_password}
          placeholder="••••••••"
        />
      </Field>

      {mutation.isError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{mutation.error?.message ?? "Something went wrong."}</span>
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        pending={mutation.isPending}
        disabled={!isValid || mutation.isPending}
      >
        Create account
      </Button>
    </form>
  );
}
