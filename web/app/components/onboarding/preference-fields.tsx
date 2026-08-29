import type { ProfileFieldsProps } from "~/types/profile";
import { SelectField } from "~/components/ui/field";
import { MultiSelectField } from "~/components/ui/multi-select-field";
import { MAX_PREFERENCES } from "~/data/experience-options";
import { SALARY_SELECT } from "~/lib/ranges";
import { LOCATION_OPTIONS } from "~/data/location-options";
import { ROLE_OPTIONS } from "~/data/role-options";

export function PreferenceFields({ draft, onChange }: ProfileFieldsProps) {
  return (
    <div className="flex flex-col gap-4">
      <MultiSelectField
        label="Roles you want"
        values={draft.preferredRoles}
        options={ROLE_OPTIONS}
        placeholder="Search roles"
        hint="We match job titles against these"
        allowCustom
        max={MAX_PREFERENCES}
        onChange={(values) => onChange("preferredRoles", values)}
      />

      <MultiSelectField
        label="Where you will work"
        values={draft.preferredLocations}
        options={LOCATION_OPTIONS}
        placeholder="Search cities"
        hint="Add Remote if you want remote roles"
        max={MAX_PREFERENCES}
        onChange={(values) => onChange("preferredLocations", values)}
      />

      <SelectField
        label="Minimum salary"
        value={draft.minimumSalary}
        placeholder="No minimum"
        options={SALARY_SELECT}
        hint="Per year, before tax. Leave blank to skip."
        onChange={(event) => onChange("minimumSalary", event.target.value)}
      />
    </div>
  );
}
