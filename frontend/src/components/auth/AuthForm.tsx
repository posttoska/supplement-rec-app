import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";

import { AuthRequestSchema, type AuthRequest } from "@/lib/schemas";
import { useLogin, useSignup } from "@/lib/hooks/useAuth";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";

type Mode = "login" | "signup";

type Props = {
  mode: Mode;
};

const SUBMIT_LABEL: Record<Mode, string> = {
  login: "Log in",
  signup: "Create account",
};

export function AuthForm({ mode }: Props) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("return") || "/";

  const loginMutation = useLogin();
  const signupMutation = useSignup();
  const mutation = mode === "login" ? loginMutation : signupMutation;

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<AuthRequest>({
    resolver: zodResolver(AuthRequestSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (data: AuthRequest) => {
    mutation.mutate(data, {
      onSuccess: () => {
        navigate(returnTo, { replace: true });
      },
    });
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
        helpText={mode === "signup" ? "At least 8 characters." : undefined}
        error={errors.password?.message}
      >
        <TextInput
          id="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          {...register("password")}
          invalid={!!errors.password}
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
        {SUBMIT_LABEL[mode]}
      </Button>
    </form>
  );
}
