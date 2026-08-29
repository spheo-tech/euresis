import { InputField, SelectField } from "~/components/ui/field";
import { SkillsField } from "~/components/ui/skills-field";
import { LOCATION_OPTIONS } from "~/data/location-options";
import type { ProfileFieldsProps } from "~/types/profile";
import {
  EXPERIENCE_SELECT,
  SALARY_SELECT,
  isFresher,
  toSelectOptionsFromNames,
  withUnlistedValue,
} from "~/lib/ranges";

const LOCATION_SELECT = toSelectOptionsFromNames(LOCATION_OPTIONS);

export function ProfileFields({ draft, onChange, missingName }: ProfileFieldsProps) {
  return (
    <div className="flex flex-col gap-4">
      <InputField
        label="Full name"
        value={draft.fullName}
        placeholder="Your name"
        autoComplete="name"
        error={missingName ? "Add your name to continue" : undefined}
        onChange={(event) => onChange("fullName", event.target.value)}
      />

      <InputField
        label="Current title"
        value={draft.headline}
        placeholder="Full Stack Developer"
        onChange={(event) => onChange("headline", event.target.value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          label="Phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={draft.phone}
          onChange={(event) => onChange("phone", event.target.value)}
        />

        <SelectField
          label="Location"
          value={draft.location}
          placeholder="Select your city"
          options={withUnlistedValue(LOCATION_SELECT, draft.location)}
          onChange={(event) => onChange("location", event.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Years of experience"
          value={String(draft.totalExperienceMonths)}
          options={EXPERIENCE_SELECT}
          onChange={(event) => onChange("totalExperienceMonths", Number(event.target.value))}
        />

        {!isFresher(draft.totalExperienceMonths) && (
          <SelectField
            label="Current salary"
            value={draft.currentSalary}
            placeholder="Select a range"
            options={SALARY_SELECT}
            hint="Per year, before tax."
            onChange={(event) => onChange("currentSalary", event.target.value)}
          />
        )}
      </div>

      <SkillsField values={draft.skills} onChange={(values) => onChange("skills", values)} />
    </div>
  );
}
