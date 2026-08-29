import { SCORE_FILTERS } from "~/data/constants";
import { cn } from "~/lib/cn";

interface ScoreFiltersProps {
  value: number;
  onChange: (value: number) => void;
}

export function ScoreFilters({ value, onChange }: ScoreFiltersProps) {
  return (
    <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
      {SCORE_FILTERS.map((filter) => (
        <button
          key={filter.value}
          type="button"
          onClick={() => onChange(filter.value)}
          className={cn(
            "min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
            value === filter.value
              ? "border-primary bg-primary-muted text-primary"
              : "border-border text-secondary hover:border-primary/40 hover:text-heading",
          )}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
