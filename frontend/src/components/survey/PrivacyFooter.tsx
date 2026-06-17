import { Lock } from "lucide-react";

export function PrivacyFooter() {
  return (
    <p className="mt-10 flex items-center justify-center gap-1.5 text-xs text-slate-500">
      <Lock className="h-3 w-3" aria-hidden />
      We never sell your answers. Your privacy is protected.
    </p>
  );
}
