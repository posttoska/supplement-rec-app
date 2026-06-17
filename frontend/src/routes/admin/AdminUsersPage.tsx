import { useState } from "react";
import { CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";

import { AdminTabs } from "@/components/admin/AdminTabs";
import { Button } from "@/components/ui/Button";
import { useAdminUsers, useSetUserActive } from "@/lib/hooks/useAdmin";
import { useAuthStore } from "@/lib/stores/auth";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const { data, isLoading, isError } = useAdminUsers();
  const toggleActive = useSetUserActive();
  const [feedback, setFeedback] = useState<
    { tone: "ok" | "err"; message: string } | null
  >(null);

  const handleToggle = (userId: string, currentActive: boolean) => {
    toggleActive.mutate(
      { userId, isActive: !currentActive },
      {
        onSuccess: (updated) => {
          setFeedback({
            tone: "ok",
            message: updated.is_active
              ? `Activated ${updated.email}.`
              : `Deactivated ${updated.email}.`,
          });
        },
        onError: (err) => {
          setFeedback({
            tone: "err",
            message: err instanceof Error ? err.message : "Could not update user.",
          });
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-emerald-600" aria-hidden />
        <h1 className="text-3xl font-semibold text-slate-900">
          Administrator panel
        </h1>
      </header>
      <p className="mt-1 text-sm text-slate-600">
        Manage registered users and the product catalog.
      </p>

      <div className="mt-8">
        <AdminTabs />
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-slate-900">Users</h2>
        <p className="mt-1 text-sm text-slate-600">
          Deactivated users keep their recommendation history but cannot log
          in until reactivated.
        </p>

        {feedback && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${
              feedback.tone === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {feedback.tone === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Registered</th>
                <th className="px-4 py-2 font-medium">Recommendations</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Role</th>
                <th className="px-4 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading users...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-rose-600">
                    Could not load users.
                  </td>
                </tr>
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No users yet.
                  </td>
                </tr>
              ) : (
                data.items.map((u) => {
                  const isSelf = currentUser?.user_id === u.user_id;
                  return (
                    <tr key={u.user_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {u.email}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatDate(u.created_at)}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {u.recommendations_count}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                            u.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {u.is_active ? "Active" : "Deactivated"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {u.is_admin ? (
                          <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                            Admin
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                            User
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="md"
                          variant={u.is_active ? "secondary" : "primary"}
                          disabled={isSelf || toggleActive.isPending}
                          pending={
                            toggleActive.isPending &&
                            toggleActive.variables?.userId === u.user_id
                          }
                          onClick={() => handleToggle(u.user_id, u.is_active)}
                          title={
                            isSelf
                              ? "You cannot deactivate your own admin account"
                              : undefined
                          }
                        >
                          {u.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
