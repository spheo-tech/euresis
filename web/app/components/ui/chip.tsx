import { cn } from "~/lib/cn";

interface ChipProps {
  label: string;
  onRemove?: () => void;
  tone?: "default" | "primary";
}

export function Chip({ label, onRemove, tone = "default" }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs",
        tone === "primary"
          ? "bg-primary-muted text-primary"
          : "border border-border bg-surface text-secondary",
      )}
    >
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="-mr-1 flex size-6 items-center justify-center text-base leading-none text-secondary hover:text-danger"
        >
          ×
        </button>
      )}
    </span>
  );
}

export function SourceBadge({ source }: { source: "parsed" | "user" }) {
  if (source === "user") return null;
  return (
    <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium text-warning">
      From résumé
    </span>
  );
}
