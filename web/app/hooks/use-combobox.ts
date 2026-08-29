import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from "react";

const MAX_SUGGESTIONS = 8;
const BLUR_CLOSE_DELAY_MS = 120;

interface UseComboboxOptions {
  values: string[];
  options: readonly string[];
  allowCustom: boolean;
  max?: number | undefined;
  onChange: (values: string[]) => void;
}

export function useCombobox({ values, options, allowCustom, max, onChange }: UseComboboxOptions) {
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const atLimit = max != null && values.length >= max;
  const selected = useMemo(
    () => new Set(values.map((value) => value.toLowerCase())),
    [values],
  );

  const suggestions = useMemo(() => {
    const query = draft.trim().toLowerCase();
    return options
      .filter((option) => !selected.has(option.toLowerCase()))
      .filter((option) => !query || option.toLowerCase().includes(query))
      .slice(0, MAX_SUGGESTIONS);
  }, [draft, options, selected]);

  const add = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (!trimmed || atLimit) return;
      if (!selected.has(trimmed.toLowerCase())) onChange([...values, trimmed]);
      setDraft("");
      setActiveIndex(0);
    },
    [atLimit, onChange, selected, values],
  );

  const remove = useCallback(
    (value: string) => onChange(values.filter((item) => item !== value)),
    [onChange, values],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!open) setOpen(true);
        if (suggestions.length === 0) return;
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex((current) => (current + step + suggestions.length) % suggestions.length);
        return;
      }

      if (event.key === "Enter" || event.key === ",") {
        const highlighted = open ? suggestions[activeIndex] : undefined;
        if (!highlighted && !allowCustom) {
          if (event.key === ",") event.preventDefault();
          return;
        }
        event.preventDefault();
        add(highlighted ?? draft);
        return;
      }

      if (event.key === "Escape") {
        setOpen(false);
        return;
      }

      if (event.key === "Backspace" && !draft && values.length > 0) {
        onChange(values.slice(0, -1));
      }
    },
    [activeIndex, add, allowCustom, draft, onChange, open, suggestions, values],
  );

  const handleBlur = useCallback(() => {
    setTimeout(() => setOpen(false), BLUR_CLOSE_DELAY_MS);
    if (allowCustom) add(draft);
    else setDraft("");
  }, [add, allowCustom, draft]);

  const handleChange = useCallback((value: string) => {
    setDraft(value);
    setOpen(true);
    setActiveIndex(0);
  }, []);

  return {
    draft,
    open,
    activeIndex,
    inputRef,
    atLimit,
    suggestions,
    add,
    remove,
    setActiveIndex,
    setOpen,
    handleKeyDown,
    handleBlur,
    handleChange,
  };
}
