import { useMemo } from "react";
import { MultiSelectField } from "~/components/ui/multi-select-field";
import { MAX_SKILLS, POPULAR_SKILLS, SKILL_OPTIONS } from "~/data/skill-options";

interface SkillsFieldProps {
  values: string[];
  onChange: (values: string[]) => void;
}

export function SkillsField({ values, onChange }: SkillsFieldProps) {
  const quickAdd = useMemo(() => {
    const selected = new Set(values.map((value) => value.toLowerCase()));
    return POPULAR_SKILLS.filter((skill) => !selected.has(skill.toLowerCase()));
  }, [values]);

  return (
    <div>
      <MultiSelectField
        label="Skills"
        values={values}
        options={SKILL_OPTIONS}
        placeholder="Search skills, or type your own"
        hint={
          values.length === 0
            ? "Pick from the list or type anything we do not have"
            : `${values.length} added`
        }
        allowCustom
        max={MAX_SKILLS}
        onChange={onChange}
      />

      {quickAdd.length > 0 && values.length < MAX_SKILLS && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-secondary">Popular:</span>
          {quickAdd.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => onChange([...values, skill])}
              className="min-h-11 rounded-full border border-border bg-surface px-3 text-xs text-secondary hover:border-primary/50 hover:text-heading"
            >
              + {skill}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
