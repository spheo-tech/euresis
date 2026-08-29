import { Link } from "react-router";
import { ROUTES } from "~/data/constants";
import { initialsFrom } from "~/lib/format";
import { Icon } from "~/components/ui/icon";

interface TopBarProps {
  name?: string | null;
  email?: string;
  unread?: number;
}

export function TopBar({ name, email = "", unread = 0 }: TopBarProps) {
  const initials = initialsFrom(name, email);

  return (
    <header className="glass-panel fixed inset-x-0 top-0 z-40 border-b border-border pt-[env(safe-area-inset-top)] sm:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Link to={ROUTES.jobs} className="text-lg font-semibold tracking-tight text-heading">
          Euresis
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex size-11 items-center justify-center rounded-xl text-secondary transition-colors active:bg-surface-raised"
          >
            <Icon name="bell" size={21} />
            {unread > 0 && (
              <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-primary ring-2 ring-background" />
            )}
          </button>

          <Link
            to={ROUTES.settings}
            aria-label="Your profile"
            className="flex size-11 items-center justify-center"
          >
            <span className="ring-primary-soft flex size-9 items-center justify-center rounded-full bg-primary-muted text-xs font-semibold text-primary">
              {initials}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
