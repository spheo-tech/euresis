import { useState, type KeyboardEvent } from "react";
import { Chip } from "./Chip";

interface ChipInputProps {
  label: string;
  values: string[];
  placeholder?: string;
  hint?: string;
  onChange: (values: string[]) => void;
}

export function ChipInput({ label, values, placeholder, hint, onChange }: ChipInputProps) {
  const [draft, setDraft] = useState("");

  const commit = () => {
    const value = draft.trim();
    if (!value) return;
    if (!values.some((existing) => existing.toLowerCase() === value.toLowerCase())) {
      onChange([...values, value]);
    }
    setDraft("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    }
    if (event.key === "Backspace" && !draft && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-heading">{label}</span>
      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-2.5">
        {values.map((value) => (
          <Chip
            key={value}
            label={value}
            tone="primary"
            onRemove={() => onChange(values.filter((item) => item !== value))}
          />
        ))}
        <input
          value={draft}
          placeholder={values.length === 0 ? placeholder : "Add another"}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
          className="min-w-32 flex-1 bg-transparent px-1 py-1 text-sm text-heading placeholder:text-secondary/60 focus:outline-none"
        />
      </div>
      {hint && <span className="mt-1 block text-xs text-secondary">{hint}</span>}
    </div>
  );
}
