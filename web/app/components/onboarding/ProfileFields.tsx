import { ChipInput } from "~/components/ui/ChipInput";
import { InputField } from "~/components/ui/Field";
import type { ProfileDraft } from "~/hooks/useProfileDraft";

interface ProfileFieldsProps {
  draft: ProfileDraft;
  onChange: <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => void;
  missingName?: boolean;
}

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

        <InputField
          label="Location"
          value={draft.location}
          placeholder="Hyderabad"
          onChange={(event) => onChange("location", event.target.value)}
        />
      </div>

      <InputField
        label="Years of experience"
        type="number"
        inputMode="numeric"
        min={0}
        max={60}
        value={Math.floor(draft.totalExperienceMonths / 12)}
        onChange={(event) => onChange("totalExperienceMonths", Number(event.target.value) * 12)}
      />

      <ChipInput
        label="Skills"
        values={draft.skills}
        placeholder="React, Node.js"
        hint="Press Enter after each skill"
        onChange={(values) => onChange("skills", values)}
      />
    </div>
  );
}

export function PreferenceFields({ draft, onChange }: ProfileFieldsProps) {
  return (
    <div className="flex flex-col gap-4">
      <ChipInput
        label="Roles you want"
        values={draft.preferredRoles}
        placeholder="Full Stack Developer"
        hint="We match job titles against these"
        onChange={(values) => onChange("preferredRoles", values)}
      />

      <ChipInput
        label="Where you will work"
        values={draft.preferredLocations}
        placeholder="Hyderabad, Remote"
        hint="Add Remote if you want remote roles"
        onChange={(values) => onChange("preferredLocations", values)}
      />

      <InputField
        label="Minimum salary"
        type="text"
        inputMode="numeric"
        value={draft.minimumSalary}
        placeholder="600000"
        hint="Per year, before tax. Leave blank to skip."
        onChange={(event) => onChange("minimumSalary", event.target.value)}
      />
    </div>
  );
}
