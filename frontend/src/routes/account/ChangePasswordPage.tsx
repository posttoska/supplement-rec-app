import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import { AccountTabs } from "@/components/account/AccountTabs";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";
import { useChangePassword } from "@/lib/hooks/useAccount";
import {
  ChangePasswordRequestSchema,
  type ChangePasswordRequest,
} from "@/lib/schemas";

export default function ChangePasswordPage() {
  const mutation = useChangePassword();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
  } = useForm<ChangePasswordRequest>({
    resolver: zodResolver(ChangePasswordRequestSchema),
    mode: "onTouched",
    defaultValues: {
      current_password: "",
      new_password: "",
      repeat_password: "",
    },
  });

  const onSubmit = (data: ChangePasswordRequest) => {
    mutation.mutate(
      {
        current_password: data.current_password,
        new_password: data.new_password,
      },
      {
        onSuccess: () => reset(),
      },
    );
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <h1 className="text-3xl font-semibold text-slate-900">Account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your account email, password, and saved recommendations.
        </p>
      </header>

      <div className="mt-8">
        <AccountTabs />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Change password</h2>
        <p className="mt-1 text-sm text-slate-600">
          Choose a strong new password with at least 8 characters, one
          uppercase letter, and one digit.
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 max-w-md space-y-4 rounded-lg border border-slate-200 bg-white p-6"
        >
          <Field
            label="Current password"
            htmlFor="current_password"
            required
            error={errors.current_password?.message}
          >
            <TextInput
              id="current_password"
              type="password"
              autoComplete="current-password"
              {...register("current_password")}
              invalid={!!errors.current_password}
            />
          </Field>

          <Field
            label="New password"
            htmlFor="new_password"
            required
            helpText="8-128 characters, one uppercase letter, one digit."
            error={errors.new_password?.message}
          >
            <TextInput
              id="new_password"
              type="password"
              autoComplete="new-password"
              {...register("new_password")}
              invalid={!!errors.new_password}
            />
          </Field>

          <Field
            label="Repeat new password"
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
            />
          </Field>

          {mutation.isError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{mutation.error?.message ?? "Could not change password."}</span>
            </div>
          )}

          {mutation.isSuccess && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>Password updated.</span>
            </div>
          )}

          <Button
            type="submit"
            pending={mutation.isPending}
            disabled={!isValid || mutation.isPending}
          >
            Change password
          </Button>
        </form>
      </section>
    </div>
  );
}
