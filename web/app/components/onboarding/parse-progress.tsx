import { cn } from "~/lib/cn";
import type { ProfileStage } from "~/types/profile";

const STEPS: Array<{ stage: ProfileStage; label: string }> = [
  { stage: "pending", label: "Uploaded" },
  { stage: "extracting", label: "Reading the text" },
  { stage: "structuring", label: "Understanding your experience" },
  { stage: "ready", label: "Ready to review" },
];

const ORDER: ProfileStage[] = ["pending", "extracting", "structuring", "ready"];

export function ParseProgress({ stage }: { stage: ProfileStage }) {
  const currentIndex = Math.max(ORDER.indexOf(stage), 0);

  return (
    <ol className="mt-8 flex flex-col gap-4">
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;

        return (
          <li key={step.stage} className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                done && "border-primary bg-primary text-on-primary",
                active && "border-primary text-primary",
                !done && !active && "border-border text-secondary",
              )}
            >
              {done ? "✓" : index + 1}
            </span>

            <span className={cn("text-sm", active ? "text-heading" : "text-secondary")}>
              {step.label}
            </span>

            {active && (
              <span className="ml-auto size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
