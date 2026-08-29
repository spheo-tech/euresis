import { cn } from "~/lib/cn";

interface SuggestionListProps {
  id: string;
  options: string[];
  activeIndex: number;
  onHover: (index: number) => void;
  onSelect: (option: string) => void;
}

export function SuggestionList({
  id,
  options,
  activeIndex,
  onHover,
  onSelect,
}: SuggestionListProps) {
  return (
    <ul
      id={id}
      role="listbox"
      className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-border bg-surface-raised py-1 shadow-lg"
    >
      {options.map((option, index) => (
        <li key={option}>
          <button
            type="button"
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onHover(index)}
            onClick={() => onSelect(option)}
            className={cn(
              "block min-h-11 w-full px-4 py-2.5 text-left text-sm text-heading",
              index === activeIndex && "bg-primary-muted text-primary",
            )}
          >
            {option}
          </button>
        </li>
      ))}
    </ul>
  );
}
