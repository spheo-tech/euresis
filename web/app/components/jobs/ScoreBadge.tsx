import { cn } from "~/lib/cn";

interface ScoreBadgeProps {
  score: number;
  label?: string;
  size?: "sm" | "lg";
}

function toneFor(score: number): string {
  if (score >= 90) return "bg-primary text-on-primary";
  if (score >= 75) return "bg-primary-muted text-primary";
  if (score >= 60) return "bg-surface-raised text-heading";
  return "bg-surface-raised text-secondary";
}

export function ScoreBadge({ score, label, size = "sm" }: ScoreBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full font-semibold",
        toneFor(score),
        size === "lg" ? "px-3.5 py-1.5 text-sm" : "px-2.5 py-1 text-xs",
      )}
    >
      {score}%{label ? <span className="font-normal opacity-80">· {label}</span> : null}
    </span>
  );
}
