import { useNavigate } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Step4PatchSchema, type Step4Patch } from "@/lib/schemas";
import { SLIDER_MAX, SLIDER_MIN } from "@/lib/constants/enums";

import { SliderRow } from "@/components/ui/SliderRow";
import { SurveyNav } from "@/components/survey/SurveyNav";
import { useSurveyOutlet } from "@/components/survey/SurveyShell";
import { usePatchStep } from "@/lib/hooks/useSurveySession";

const SLIDERS = [
  {
    name: "priority_safety" as const,
    label: "Safety",
    helpText: "How important is product safety to you?",
    anchorLow: "I'm flexible",
    anchorHigh: "Top priority",
  },
  {
    name: "priority_evidence" as const,
    label: "Scientific evidence",
    helpText: "How important is research backing?",
    anchorLow: "Don't care",
    anchorHigh: "Must be proven",
  },
  {
    name: "priority_value" as const,
    label: "Price / value",
    helpText: "How price-conscious are you?",
    anchorLow: "Money no object",
    anchorHigh: "Cheap as possible",
  },
  {
    name: "priority_brand" as const,
    label: "Brand reputation",
    helpText: "Does brand name matter to you?",
    anchorLow: "Don't care",
    anchorHigh: "Only trusted brands",
  },
] as const;

export default function SurveyStep4() {
  const navigate = useNavigate();
  const { session, sessionId } = useSurveyOutlet();
  const patchMutation = usePatchStep(sessionId);

  const {
    control,
    handleSubmit,
    register,
    formState: { isValid },
  } = useForm<Step4Patch>({
    resolver: zodResolver(Step4PatchSchema),
    mode: "onChange",
    defaultValues: {
      step: 4,
      priority_safety: session.priority_safety ?? 3,
      priority_evidence: session.priority_evidence ?? 3,
      priority_value: session.priority_value ?? 3,
      priority_brand: session.priority_brand ?? 3,
    },
  });

  const onSubmit = (data: Step4Patch) => {
    patchMutation.mutate(data, {
      onSuccess: (result) => {
        if (result.ok) navigate("/survey/compute");
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <input type="hidden" {...register("step")} value={4} />

      <div className="space-y-3">
        {SLIDERS.map((s) => (
          <Controller
            key={s.name}
            name={s.name}
            control={control}
            render={({ field }) => (
              <SliderRow
                label={s.label}
                helpText={s.helpText}
                anchorLow={s.anchorLow}
                anchorHigh={s.anchorHigh}
                min={SLIDER_MIN}
                max={SLIDER_MAX}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        ))}
      </div>

      <p className="rounded-md bg-slate-100 px-3 py-2 text-xs text-slate-600">
        Tip: the safety slider tunes how strict we are about excluding products.
        The others affect ranking among safe products.
      </p>

      <SurveyNav
        prevHref="/survey/step3"
        nextLabel="Get my results"
        pending={patchMutation.isPending}
        canAdvance={isValid && !patchMutation.isPending}
      />
    </form>
  );
}
