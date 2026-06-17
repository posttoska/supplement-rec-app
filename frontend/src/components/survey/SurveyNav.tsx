import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Props = {
  prevHref?: string;
  /** When provided, button text changes from "Next" to this. */
  nextLabel?: string;
  pending?: boolean;
  /** Submit handler for the form. */
  onNext?: () => void;
  /** Whether the form is currently valid (used to enable/disable Next). */
  canAdvance: boolean;
};

export function SurveyNav({
  prevHref,
  nextLabel = "Next",
  pending = false,
  canAdvance,
}: Props) {
  const navigate = useNavigate();
  return (
    <div className="mt-8 flex items-center justify-between gap-3">
      {prevHref ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => navigate(prevHref)}
          disabled={pending}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Previous
        </Button>
      ) : (
        <div />
      )}
      <Button
        type="submit"
        size="lg"
        pending={pending}
        disabled={!canAdvance}
      >
        {nextLabel}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Button>
    </div>
  );
}
