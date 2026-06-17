import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ShieldCheck,
  Plus,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { AdminTabs } from "@/components/admin/AdminTabs";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import {
  useAdminProducts,
  useCreateProduct,
  useDeleteProduct,
  useUpdateProduct,
} from "@/lib/hooks/useAdmin";
import {
  CreateProductRequestSchema,
  type AdminProduct,
  type CreateProductRequest,
} from "@/lib/schemas";

const CATEGORY_OPTIONS = [
  "vitamins",
  "minerals",
  "probiotics",
  "protein",
  "collagen",
  "herbals",
  "enzymes",
  "multivitamins",
  "omega",
  "mushrooms",
  "other",
] as const;

const FORM_OPTIONS = [
  "capsules",
  "tablets",
  "powder",
  "liquid",
  "gummy",
  "other",
] as const;

type FormValues = CreateProductRequest;

const EMPTY_FORM: FormValues = {
  product_name: "",
  brand_name: "",
  product_url: "",
  category_primary_flag: null,
  form_flag: null,
  min_age_years: null,
  max_age_years: null,
};

export default function AdminProductsPage() {
  const { data, isLoading, isError } = useAdminProducts();
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<
    { tone: "ok" | "err"; message: string } | null
  >(null);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Products</h2>
            <p className="mt-1 text-sm text-slate-600">
              {data ? `${data.items.length} products in the catalog.` : ""}
            </p>
          </div>
          <Button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Add product
          </Button>
        </div>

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

        {showForm && (
          <ProductForm
            initial={editing}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
            onSaveCreate={async (values) => {
              try {
                const created = await createMutation.mutateAsync(values);
                setFeedback({
                  tone: "ok",
                  message: `Added "${created.product_name}" to the catalog.`,
                });
                setShowForm(false);
                setEditing(null);
              } catch (err) {
                setFeedback({
                  tone: "err",
                  message:
                    err instanceof Error
                      ? err.message
                      : "Could not create product.",
                });
              }
            }}
            onSaveEdit={async (productId, values) => {
              try {
                const updated = await updateMutation.mutateAsync({
                  productId,
                  body: values,
                });
                setFeedback({
                  tone: "ok",
                  message: `Updated "${updated.product_name}".`,
                });
                setShowForm(false);
                setEditing(null);
              } catch (err) {
                setFeedback({
                  tone: "err",
                  message:
                    err instanceof Error
                      ? err.message
                      : "Could not update product.",
                });
              }
            }}
            pending={createMutation.isPending || updateMutation.isPending}
          />
        )}

        <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2 font-medium">Product</th>
                <th className="px-4 py-2 font-medium">Brand</th>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 font-medium">Form</th>
                <th className="px-4 py-2 font-medium">Trust</th>
                <th className="px-4 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Loading products...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-rose-600">
                    Could not load products.
                  </td>
                </tr>
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No products yet.
                  </td>
                </tr>
              ) : (
                data.items.map((p) => (
                  <tr key={p.product_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {p.product_name}
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        ID: {p.product_id}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {p.brand_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {p.category_primary_flag ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {p.form_flag ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {p.trust_score ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="md"
                          variant="secondary"
                          onClick={() => {
                            setEditing(p);
                            setShowForm(true);
                          }}
                        >
                          <Edit3 className="h-4 w-4" aria-hidden />
                          Edit
                        </Button>
                        <Button
                          size="md"
                          variant="secondary"
                          pending={
                            deleteMutation.isPending &&
                            deleteMutation.variables === p.product_id
                          }
                          onClick={async () => {
                            if (
                              !window.confirm(
                                `Remove "${p.product_name}" from the catalog?`,
                              )
                            ) {
                              return;
                            }
                            try {
                              await deleteMutation.mutateAsync(p.product_id);
                              setFeedback({
                                tone: "ok",
                                message: `Removed "${p.product_name}".`,
                              });
                            } catch (err) {
                              setFeedback({
                                tone: "err",
                                message:
                                  err instanceof Error
                                    ? err.message
                                    : "Could not delete product.",
                              });
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                          Remove
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

type FormProps = {
  initial: AdminProduct | null;
  onCancel: () => void;
  onSaveCreate: (values: FormValues) => void | Promise<void>;
  onSaveEdit: (productId: number, values: FormValues) => void | Promise<void>;
  pending: boolean;
};

function ProductForm({
  initial,
  onCancel,
  onSaveCreate,
  onSaveEdit,
  pending,
}: FormProps) {
  const isEdit = initial !== null;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(CreateProductRequestSchema),
    mode: "onTouched",
    defaultValues: initial
      ? {
          product_name: initial.product_name,
          brand_name: initial.brand_name ?? "",
          product_url: initial.product_url ?? "",
          category_primary_flag: initial.category_primary_flag ?? null,
          form_flag: initial.form_flag ?? null,
          min_age_years: initial.min_age_years ?? null,
          max_age_years: initial.max_age_years ?? null,
        }
      : EMPTY_FORM,
  });

  const onSubmit = (values: FormValues) => {
    if (isEdit && initial) {
      void onSaveEdit(initial.product_id, values);
    } else {
      void onSaveCreate(values);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50/40 p-5"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-900">
          {isEdit ? `Edit "${initial?.product_name}"` : "Add a new product"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-slate-900"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Product name"
          htmlFor="product_name"
          required
          error={errors.product_name?.message}
        >
          <TextInput
            id="product_name"
            {...register("product_name")}
            invalid={!!errors.product_name}
          />
        </Field>
        <Field
          label="Brand name"
          htmlFor="brand_name"
          required
          error={errors.brand_name?.message}
          helpText="New brands are added automatically."
        >
          <TextInput
            id="brand_name"
            {...register("brand_name")}
            invalid={!!errors.brand_name}
          />
        </Field>
        <Field
          label="Product URL"
          htmlFor="product_url"
          required
          error={errors.product_url?.message}
        >
          <TextInput
            id="product_url"
            type="url"
            placeholder="https://..."
            {...register("product_url")}
            invalid={!!errors.product_url}
          />
        </Field>
        <Field label="Category" htmlFor="category_primary_flag">
          <select
            id="category_primary_flag"
            {...register("category_primary_flag")}
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-emerald-400 focus:outline-none"
          >
            <option value="">(none)</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Form" htmlFor="form_flag">
          <select
            id="form_flag"
            {...register("form_flag")}
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-emerald-400 focus:outline-none"
          >
            <option value="">(none)</option>
            {FORM_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Min age"
            htmlFor="min_age_years"
            error={errors.min_age_years?.message}
          >
            <TextInput
              id="min_age_years"
              type="number"
              min={0}
              max={120}
              {...register("min_age_years", {
                setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
              })}
              invalid={!!errors.min_age_years}
            />
          </Field>
          <Field
            label="Max age"
            htmlFor="max_age_years"
            error={errors.max_age_years?.message}
          >
            <TextInput
              id="max_age_years"
              type="number"
              min={0}
              max={120}
              {...register("max_age_years", {
                setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
              })}
              invalid={!!errors.max_age_years}
            />
          </Field>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <Button type="submit" pending={pending}>
          {isEdit ? "Save changes" : "Add product"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
