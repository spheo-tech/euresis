import { initialsFrom } from "~/lib/format";

interface ProfileHeaderProps {
  name: string | null;
  email: string;
  experience: string;
  skills: number;
}

export function ProfileHeader({ name, email, experience, skills }: ProfileHeaderProps) {
  return (
    <header className="surface-card mb-8 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6">
      <span className="ring-primary-soft flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-muted text-lg font-semibold text-primary">
        {initialsFrom(name, email)}
      </span>

      <div className="min-w-0">
        <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
          {name ?? "Your profile"}
        </h1>
        <p className="mt-1 truncate text-sm text-secondary">{email}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-surface-raised px-2.5 py-1 text-xs text-secondary">
            {experience}
          </span>
          <span className="rounded-full bg-surface-raised px-2.5 py-1 text-xs text-secondary">
            {skills} {skills === 1 ? "skill" : "skills"}
          </span>
        </div>
      </div>
    </header>
  );
}
