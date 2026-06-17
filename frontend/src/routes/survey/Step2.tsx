import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Moon,
  Zap,
  Bone,
  ShieldPlus,
  Brain,
  HeartPulse,
  CircleDot,
  Apple,
  HelpCircle,
} from "lucide-react";

import { Step2PatchSchema, type Step2Patch } from "@/lib/schemas";
import {
  PRIMARY_GOALS,
  SECONDARY_GOALS,
  MAX_SECONDARY_GOALS,
  OTHER_GOAL_MAX_LEN,
  type PrimaryGoal,
  type SecondaryGoal,
} from "@/lib/constants/enums";
import { messageFor, type ErrorCode } from "@/lib/constants/error-codes";

import { Field } from "@/components/ui/Field";
import { RadioCard } from "@/components/ui/RadioCard";
import { CheckboxCard } from "@/components/ui/CheckboxCard";
import { TextInput } from "@/components/ui/TextInput";
import { SurveyNav } from "@/components/survey/SurveyNav";
import { useSurveyOutlet } from "@/components/survey/SurveyShell";
import { usePatchStep } from "@/lib/hooks/useSurveySession";

const GOAL_META: Record<PrimaryGoal, { label: string; description: string; icon: React.ReactNode }> = {
  sleep: { label: "Better sleep", description: "Falling asleep, staying asleep, recovery.", icon: <Moon className="h-4 w-4" /> },
  energy: { label: "More energy", description: "Less fatigue, daily stamina.", icon: <Zap className="h-4 w-4" /> },
  joint: { label: "Joint health", description: "Mobility, stiffness, comfort.", icon: <CircleDot className="h-4 w-4" /> },
  immune: { label: "Immune support", description: "Catching fewer bugs, recovery.", icon: <ShieldPlus className="h-4 w-4" /> },
  mental_clarity: { label: "Mental clarity", description: "Focus, recall, calm.", icon: <Brain className="h-4 w-4" /> },
  heart: { label: "Heart health", description: "Cardiovascular wellness.", icon: <HeartPulse className="h-4 w-4" /> },
  bone: { label: "Bone health", description: "Density, strength, posture.", icon: <Bone className="h-4 w-4" /> },
  digestive: { label: "Digestive health", description: "Gut comfort, regularity.", icon: <Apple className="h-4 w-4" /> },
  other: { label: "Something else", description: "Tell us in your own words.", icon: <HelpCircle className="h-4 w-4" /> },
};

export default function SurveyStep2() {
  const navigate = useNavigate();
  const { session, sessionId } = useSurveyOutlet();
  const patchMutation = usePatchStep(sessionId);
  const previousPrimary = useRef<PrimaryGoal | undefined>(session.primary_goal);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<Step2Patch>({
    resolver: zodResolver(Step2PatchSchema),
    mode: "onTouched",
    defaultValues: {
      step: 2,
      primary_goal: session.primary_goal,
      secondary_goals: session.secondary_goals ?? [],
      other_goal_text: session.other_goal_text,
    },
  });

  const primary = watch("primary_goal");
  const secondary = watch("secondary_goals") ?? [];

  // If user picks a primary that's currently in secondary, auto-remove it.
  useEffect(() => {
    if (primary && primary !== "other" && secondary.includes(primary as SecondaryGoal)) {
      setValue(
        "secondary_goals",
        secondary.filter((g) => g !== primary),
      );
    }
  }, [primary, secondary, setValue]);

  // When primary changes away from "other", clear the free text.
  useEffect(() => {
    if (previousPrimary.current && previousPrimary.current !== primary && primary !== "other") {
      setValue("other_goal_text", undefined);
    }
    previousPrimary.current = primary;
  }, [primary, setValue]);

  const secondaryAtCap = secondary.length >= MAX_SECONDARY_GOALS;

  const onSubmit = (data: Step2Patch) => {
    patchMutation.mutate(data, {
      onSuccess: (result) => {
        if (result.ok) navigate("/survey/step3");
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <input type="hidden" {...register("step")} value={2} />

      {/* Primary goal */}
      <Field
        label="What's your primary goal?"
        helpText="Pick the one that matters most to you."
        required
        error={errors.primary_goal ? messageFor(errors.primary_goal.message as ErrorCode, "Pick a primary goal.") : undefined}
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PRIMARY_GOALS.map((g) => {
            const meta = GOAL_META[g];
            return (
              <RadioCard
                key={g}
                {...register("primary_goal")}
                value={g}
                label={meta.label}
                description={meta.description}
                icon={meta.icon}
                checked={primary === g}
              />
            );
          })}
        </div>
      </Field>

      {/* Other goal text */}
      {primary === "other" && (
        <Field
          label="Tell us about your goal"
          htmlFor="other_goal_text"
          helpText={`Between 3 and ${OTHER_GOAL_MAX_LEN} characters.`}
          required
          error={
            errors.other_goal_text
              ? messageFor(errors.other_goal_text.message as ErrorCode, "Please describe your goal.")
              : undefined
          }
        >
          <TextInput
            id="other_goal_text"
            {...register("other_goal_text")}
            invalid={!!errors.other_goal_text}
            placeholder="e.g. better skin, recovery after exercise…"
            maxLength={OTHER_GOAL_MAX_LEN}
          />
        </Field>
      )}

      {/* Secondary goals */}
      <Field
        label="Anything else?"
        helpText={`Pick up to ${MAX_SECONDARY_GOALS} other goals (optional).`}
        error={
          errors.secondary_goals
            ? messageFor(errors.secondary_goals.message as ErrorCode, "Check your secondary goals.")
            : undefined
        }
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SECONDARY_GOALS.map((g) => {
            const meta = GOAL_META[g];
            const isChecked = secondary.includes(g);
            const isPrimary = primary !== "other" && primary === g;
            const disabled = (secondaryAtCap && !isChecked) || isPrimary;
            return (
              <CheckboxCard
                key={g}
                {...register("secondary_goals")}
                value={g}
                label={meta.label}
                description={isPrimary ? "(already your primary)" : meta.description}
                checked={isChecked}
                disabled={disabled}
              />
            );
          })}
        </div>
      </Field>

      <SurveyNav
        prevHref="/survey/step1"
        pending={patchMutation.isPending}
        canAdvance={isValid && !patchMutation.isPending}
      />
    </form>
  );
}
