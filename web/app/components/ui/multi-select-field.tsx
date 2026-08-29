import { useId } from "react";
import { Chip } from "~/components/ui/chip";
import { SuggestionList } from "~/components/ui/suggestion-list";
import { useCombobox } from "~/hooks/use-combobox";

interface MultiSelectFieldProps {
  label: string;
  values: string[];
  options: readonly string[];
  placeholder?: string;
  hint?: string;
  allowCustom?: boolean;
  max?: number;
  onChange: (values: string[]) => void;
}

export function MultiSelectField({
  label,
  values,
  options,
  placeholder,
  hint,
  allowCustom = false,
  max,
  onChange,
}: MultiSelectFieldProps) {
  const listId = useId();
  const combobox = useCombobox({ values, options, allowCustom, max, onChange });

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-heading">{label}</span>

      <div className="relative">
        <div
          onClick={() => combobox.inputRef.current?.focus()}
          className="flex min-h-11 flex-wrap gap-2 rounded-xl border border-border bg-surface p-2.5 focus-within:border-primary"
        >
          {values.map((value) => (
            <Chip key={value} label={value} tone="primary" onRemove={() => combobox.remove(value)} />
          ))}
          {!combobox.atLimit && (
            <input
              ref={combobox.inputRef}
              value={combobox.draft}
              role="combobox"
              aria-expanded={combobox.open}
              aria-controls={listId}
              aria-autocomplete="list"
              placeholder={values.length === 0 ? placeholder : "Add another"}
              onChange={(event) => combobox.handleChange(event.target.value)}
              onFocus={() => combobox.setOpen(true)}
              onKeyDown={combobox.handleKeyDown}
              onBlur={combobox.handleBlur}
              className="min-w-32 flex-1 bg-transparent px-1 py-1 text-sm text-heading placeholder:text-secondary/60 focus:outline-none"
            />
          )}
        </div>

        {combobox.open && combobox.suggestions.length > 0 && (
          <SuggestionList
            id={listId}
            options={combobox.suggestions}
            activeIndex={combobox.activeIndex}
            onHover={combobox.setActiveIndex}
            onSelect={(option) => {
              combobox.add(option);
              combobox.inputRef.current?.focus();
            }}
          />
        )}
      </div>

      {hint && <span className="mt-1 block text-xs text-secondary">{hint}</span>}
    </div>
  );
}
