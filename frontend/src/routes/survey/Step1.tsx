import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Baby, UserCog, HeartHandshake } from "lucide-react";

import {
  Step1PatchSchema,
  type Step1Patch,
} from "@/lib/schemas";
import {
  ALLOWED_AGE_BANDS,
  PERSONA_TYPES,
  PREGNANCY_STAGES,
  PREGNANCY_STATUSES,
  type AgeBand,
  type PersonaType,
} from "@/lib/constants/enums";
import { messageFor, type ErrorCode } from "@/lib/constants/error-codes";

import { Field } from "@/components/ui/Field";
import { RadioCard } from "@/components/ui/RadioCard";
import { Select } from "@/components/ui/Select";
import { CheckboxCard } from "@/components/ui/CheckboxCard";
import { SurveyNav } from "@/components/survey/SurveyNav";
import { useSurveyOutlet } from "@/components/survey/SurveyShell";
import { usePatchStep } from "@/lib/hooks/useSurveySession";

const PERSONA_OPTIONS: Record<PersonaType, { label: string; description: string; icon: React.ReactNode }> = {
  self: {
    label: "Me (adult)",
    description: "Recommendations for myself.",
    icon: <User className="h-4 w-4" />,
  },
  child: {
    label: "My child",
    description: "I'm choosing for a child.",
    icon: <Baby className="h-4 w-4" />,
  },
  senior: {
    label: "Someone over 65",
    description: "I'm choosing for an older adult.",
    icon: <UserCog className="h-4 w-4" />,
  },
  pregnant_nursing: {
    label: "Pregnant or nursing",
    description: "Extra-conservative recommendations.",
    icon: <HeartHandshake className="h-4 w-4" />,
  },
};

const AGE_BAND_LABEL: Record<AgeBand, string> = {
  "0_2": "0–2 years",
  "3_6": "3–6 years",
  "7_12": "7–12 years",
  "13_17": "13–17 years",
  "18_30": "18–30",
  "31_50": "31–50",
  "51_70": "51–70",
  "65_70": "65–70",
  "70_plus": "70+",
};

const PREGNANCY_STATUS_LABEL: Record<(typeof PREGNANCY_STATUSES)[number], string> = {
  pregnant: "Pregnant",
  nursing: "Nursing",
  both: "Pregnant and nursing",
};

const PREGNANCY_STAGE_LABEL: Record<(typeof PREGNANCY_STAGES)[number], string> = {
  trimester_1: "Trimester 1",
  trimester_2: "Trimester 2",
  trimester_3: "Trimester 3",
  postpartum: "Postpartum",
};

export default function SurveyStep1() {
  const navigate = useNavigate();
  const { session, sessionId } = useSurveyOutlet();
  const patchMutation = usePatchStep(sessionId);
  const previousPersona = useRef<PersonaType | undefined>(session.persona_type);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<Step1Patch>({
    resolver: zodResolver(Step1PatchSchema),
    mode: "onTouched",
    defaultValues: {
      step: 1,
      persona_type: session.persona_type,
      age_band: session.age_band,
      guardian_confirm: session.guardian_confirm ?? false,
      pregnancy_status: session.pregnancy_status,
      pregnancy_stage: session.pregnancy_stage,
    },
  });

  const persona = watch("persona_type");

  // When persona changes, reset dependent fields so stale values don't cause
  // schema validation surprises (e.g. age_band "13_17" + persona "self").
  useEffect(() => {
    if (previousPersona.current && previousPersona.current !== persona) {
      setValue("age_band", undefined as unknown as AgeBand);
      setValue("guardian_confirm", false);
      setValue("pregnancy_status", undefined);
      setValue("pregnancy_stage", undefined);
    }
    previousPersona.current = persona;
  }, [persona, setValue]);

  const ageBands = persona ? ALLOWED_AGE_BANDS[persona] : [];

  const onSubmit = (data: Step1Patch) => {
    patchMutation.mutate(data, {
      onSuccess: (result) => {
        if (result.ok) navigate("/survey/step2");
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <input type="hidden" {...register("step")} value={1} />

      {/* Persona */}
      <Field
        label="Who are we recommending for?"
        helpText="This sets the safety constraints for the rest of the survey."
        required
        error={errors.persona_type ? messageFor(errors.persona_type.message as ErrorCode, "Pick one of the options.") : undefined}
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PERSONA_TYPES.map((p) => {
            const opt = PERSONA_OPTIONS[p];
            return (
              <RadioCard
                key={p}
                {...register("persona_type")}
                value={p}
                label={opt.label}
                description={opt.description}
                icon={opt.icon}
                checked={persona === p}
              />
            );
          })}
        </div>
      </Field>

      {/* Age band */}
      {persona && (
        <Field
          label="Age band"
          htmlFor="age_band"
          required
          error={errors.age_band ? messageFor(errors.age_band.message as ErrorCode, "Pick an age band.") : undefined}
        >
          <Select
            id="age_band"
            {...register("age_band")}
            invalid={!!errors.age_band}
            defaultValue=""
          >
            <option value="" disabled>
              Select your age range…
            </option>
            {ageBands.map((b) => (
              <option key={b} value={b}>
                {AGE_BAND_LABEL[b]}
              </option>
            ))}
          </Select>
        </Field>
      )}

      {/* Child: guardian confirm */}
      {persona === "child" && (
        <Field
          label="Guardian confirmation"
          required
          error={errors.guardian_confirm ? messageFor("GUARDIAN_CONFIRM_REQUIRED") : undefined}
        >
          <CheckboxCard
            {...register("guardian_confirm")}
            label="I am a parent or legal guardian."
            description="Required for child-persona recommendations."
            checked={watch("guardian_confirm") ?? false}
          />
        </Field>
      )}

      {/* Pregnant / nursing extras */}
      {persona === "pregnant_nursing" && (
        <>
          <Field
            label="Pregnancy status"
            htmlFor="pregnancy_status"
            required
            error={errors.pregnancy_status ? messageFor("REQUIRED") : undefined}
          >
            <Select
              id="pregnancy_status"
              {...register("pregnancy_status")}
              invalid={!!errors.pregnancy_status}
              defaultValue=""
            >
              <option value="" disabled>
                Select status…
              </option>
              {PREGNANCY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {PREGNANCY_STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Pregnancy stage"
            htmlFor="pregnancy_stage"
            required
            error={errors.pregnancy_stage ? messageFor("REQUIRED") : undefined}
          >
            <Select
              id="pregnancy_stage"
              {...register("pregnancy_stage")}
              invalid={!!errors.pregnancy_stage}
              defaultValue=""
            >
              <option value="" disabled>
                Select stage…
              </option>
              {PREGNANCY_STAGES.map((s) => (
                <option key={s} value={s}>
                  {PREGNANCY_STAGE_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>
        </>
      )}

      <SurveyNav
        pending={patchMutation.isPending}
        canAdvance={isValid && !patchMutation.isPending}
      />
    </form>
  );
}
