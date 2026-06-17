import { useNavigate } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pill, HeartHandshake } from "lucide-react";

import { Step3PatchSchema, type Step3Patch } from "@/lib/schemas";
import {
  MEDICATION_CLASSES,
  DIETARY_PREFERENCES,
  MEDICATION_NONE,
  DIETARY_NO_RESTRICTIONS,
  type MedicationClass,
  type DietaryPreference,
} from "@/lib/constants/enums";
import { messageFor, type ErrorCode } from "@/lib/constants/error-codes";

import { Field } from "@/components/ui/Field";
import { CheckboxCard } from "@/components/ui/CheckboxCard";
import { SurveyNav } from "@/components/survey/SurveyNav";
import { useSurveyOutlet } from "@/components/survey/SurveyShell";
import { usePatchStep } from "@/lib/hooks/useSurveySession";

const MED_LABEL: Record<MedicationClass, { label: string; description: string }> = {
  blood_thinners: {
    label: "Blood thinners",
    description: "Warfarin, aspirin, apixaban, etc.",
  },
  blood_pressure_meds: {
    label: "Blood pressure medication",
    description: "ACE inhibitors, beta blockers, etc.",
  },
  diabetes_meds: {
    label: "Diabetes medication",
    description: "Insulin, metformin, etc.",
  },
  antidepressants: {
    label: "Antidepressants",
    description: "SSRIs, SNRIs, MAOIs, etc.",
  },
  none: {
    label: "None of these",
    description: "I don't take any of the above.",
  },
};

const DIET_LABEL: Record<DietaryPreference, { label: string; description: string }> = {
  vegan: { label: "Vegan", description: "No animal-derived ingredients." },
  vegetarian: { label: "Vegetarian", description: "No meat or fish." },
  gluten_free: { label: "Gluten-free", description: "No wheat, barley, or rye." },
  dairy_free: { label: "Dairy-free", description: "No milk, cheese, whey, etc." },
  no_restrictions: {
    label: "No restrictions",
    description: "I'm fine with any ingredients.",
  },
};

export default function SurveyStep3() {
  const navigate = useNavigate();
  const { session, sessionId } = useSurveyOutlet();
  const patchMutation = usePatchStep(sessionId);

  // If the user picked the pregnant_nursing persona in Step 1, this field is
  // auto-true and hidden. Otherwise the toggle lives in this step.
  const isPregnantPersona = session.persona_type === "pregnant_nursing";

  const {
    control,
    handleSubmit,
    register,
    watch,
    formState: { errors, isValid },
  } = useForm<Step3Patch>({
    resolver: zodResolver(Step3PatchSchema),
    mode: "onTouched",
    defaultValues: {
      step: 3,
      pregnant_or_nursing: isPregnantPersona ? true : (session.pregnant_or_nursing ?? false),
      medication_classes: session.medication_classes ?? [],
      dietary_preferences: session.dietary_preferences ?? [],
    },
  });

  const onSubmit = (data: Step3Patch) => {
    patchMutation.mutate(data, {
      onSuccess: (result) => {
        if (result.ok) navigate("/survey/step4");
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <input type="hidden" {...register("step")} value={3} />

      {/* Pregnant / nursing — auto-true if persona said so, otherwise a toggle */}
      {isPregnantPersona ? (
        <input type="hidden" {...register("pregnant_or_nursing")} value="true" />
      ) : (
        <Field
          label="Are you currently pregnant or nursing?"
          helpText="Even if your persona above was 'Me', this triggers extra safety filters."
        >
          <CheckboxCard
            {...register("pregnant_or_nursing")}
            label="Yes, I'm currently pregnant or nursing"
            checked={watch("pregnant_or_nursing") ?? false}
          />
        </Field>
      )}

      {/* Medication classes — mutex with 'none' */}
      <Field
        label="Do you take any of these medications?"
        helpText="Some supplements interact with these. Pick all that apply, or 'None of these'."
        required
        error={
          errors.medication_classes
            ? messageFor(errors.medication_classes.message as ErrorCode, "Pick at least one.")
            : undefined
        }
      >
        <Controller
          name="medication_classes"
          control={control}
          render={({ field }) => (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MEDICATION_CLASSES.map((m) => {
                const meta = MED_LABEL[m];
                const checked = field.value.includes(m);
                const isSentinel = m === MEDICATION_NONE;
                const handleChange = () => {
                  if (checked) {
                    field.onChange(field.value.filter((v) => v !== m));
                    return;
                  }
                  if (isSentinel) {
                    // Picking "None" clears everything else.
                    field.onChange([MEDICATION_NONE]);
                  } else {
                    // Picking a real med clears the "None" sentinel.
                    field.onChange(
                      [...field.value.filter((v) => v !== MEDICATION_NONE), m],
                    );
                  }
                };
                return (
                  <CheckboxCard
                    key={m}
                    label={meta.label}
                    description={meta.description}
                    checked={checked}
                    onChange={handleChange}
                  />
                );
              })}
            </div>
          )}
        />
      </Field>

      {/* Dietary preferences — mutex with 'no_restrictions' */}
      <Field
        label="Any dietary preferences?"
        helpText="We'll filter products to match. Pick all that apply, or 'No restrictions'."
        required
        error={
          errors.dietary_preferences
            ? messageFor(errors.dietary_preferences.message as ErrorCode, "Pick at least one.")
            : undefined
        }
      >
        <Controller
          name="dietary_preferences"
          control={control}
          render={({ field }) => (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DIETARY_PREFERENCES.map((d) => {
                const meta = DIET_LABEL[d];
                const checked = field.value.includes(d);
                const isSentinel = d === DIETARY_NO_RESTRICTIONS;
                const handleChange = () => {
                  if (checked) {
                    field.onChange(field.value.filter((v) => v !== d));
                    return;
                  }
                  if (isSentinel) {
                    field.onChange([DIETARY_NO_RESTRICTIONS]);
                  } else {
                    field.onChange(
                      [...field.value.filter((v) => v !== DIETARY_NO_RESTRICTIONS), d],
                    );
                  }
                };
                return (
                  <CheckboxCard
                    key={d}
                    label={meta.label}
                    description={meta.description}
                    checked={checked}
                    onChange={handleChange}
                  />
                );
              })}
            </div>
          )}
        />
      </Field>

      {/* Friendly footer reminder */}
      <p className="flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
        <Pill className="h-4 w-4 shrink-0" aria-hidden />
        Always check with your doctor about supplement-medication interactions.
        {isPregnantPersona && (
          <span className="ml-1 inline-flex items-center gap-1">
            <HeartHandshake className="h-4 w-4 shrink-0" aria-hidden />
            Extra-conservative recommendations applied.
          </span>
        )}
      </p>

      <SurveyNav
        prevHref="/survey/step2"
        pending={patchMutation.isPending}
        canAdvance={isValid && !patchMutation.isPending}
      />
    </form>
  );
}
