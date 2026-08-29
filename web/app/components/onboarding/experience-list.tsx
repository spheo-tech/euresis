import { SourceBadge } from "~/components/ui/chip";
import { formatDateRange } from "~/lib/format";
import type { Education, Experience } from "~/types/profile";

export function ExperienceList({ items }: { items: Experience[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-secondary">No roles found. You can add them in settings.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-heading">{item.title}</p>
              <p className="text-sm text-secondary">{item.organisation}</p>
            </div>
            <SourceBadge source={item.source} />
          </div>
          <p className="mt-1 text-xs text-secondary">
            {formatDateRange(item.startedOn, item.endedOn, item.isCurrent)}
            {item.location ? ` · ${item.location}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function EducationList({ items }: { items: Education[] }) {
  if (items.length === 0) return null;

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-heading">
                {item.qualification ?? "Qualification"}
              </p>
              <p className="text-sm text-secondary">{item.institution}</p>
            </div>
            <SourceBadge source={item.source} />
          </div>
          <p className="mt-1 text-xs text-secondary">
            {formatDateRange(item.startedOn, item.endedOn, false)}
            {item.fieldOfStudy ? ` · ${item.fieldOfStudy}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}
