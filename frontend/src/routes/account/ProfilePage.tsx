import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import { AccountTabs } from "@/components/account/AccountTabs";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/lib/stores/auth";
import { useUpdateEmail } from "@/lib/hooks/useAccount";
import {
  UpdateProfileRequestSchema,
  type UpdateProfileRequest,
} from "@/lib/schemas";

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const mutation = useUpdateEmail();

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<UpdateProfileRequest>({
    resolver: zodResolver(UpdateProfileRequestSchema),
    mode: "onTouched",
    defaultValues: { email: user?.email ?? "" },
  });

  const onSubmit = (data: UpdateProfileRequest) => {
    mutation.mutate(data, {
      onSuccess: (updated) => {
        reset({ email: updated.email });
      },
    });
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
        <h2 className="text-lg font-semibold text-slate-900">Profile</h2>
        <p className="mt-1 text-sm text-slate-600">
          Your email is how you log in. Changing it updates your sign-in
          address immediately.
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-6 max-w-md space-y-4 rounded-lg border border-slate-200 bg-white p-6"
        >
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
              {...register("email")}
              invalid={!!errors.email}
            />
          </Field>

          {mutation.isError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{mutation.error?.message ?? "Could not save changes."}</span>
            </div>
          )}

          {mutation.isSuccess && !isDirty && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>Profile updated.</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              pending={mutation.isPending}
              disabled={!isDirty || mutation.isPending}
            >
              Save changes
            </Button>
            {isDirty && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => reset({ email: user?.email ?? "" })}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </section>

      <section className="mt-10 rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Account ID</h2>
        <p className="mt-1 text-sm text-slate-600">
          Provide this if you contact support about your account.
        </p>
        <p className="mt-3 font-mono text-sm text-slate-700">
          {user?.user_id ?? "—"}
        </p>
      </section>
    </div>
  );
}
