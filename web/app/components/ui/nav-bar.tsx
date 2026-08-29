import { NavLink } from "react-router";
import { cn } from "~/lib/cn";
import { ROUTES } from "~/data/constants";
import { Icon, type IconName } from "~/components/ui/icon";

const ITEMS: { to: string; label: string; icon: IconName }[] = [
  { to: ROUTES.jobs, label: "Jobs", icon: "search" },
  { to: ROUTES.applications, label: "Applications", icon: "clipboard" },
  { to: ROUTES.settings, label: "Profile", icon: "user" },
];

export function NavBar() {
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden">
        <ul className="flex">
          {ITEMS.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                    isActive ? "text-primary" : "text-secondary",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-primary" />
                    )}
                    <Icon name={item.icon} size={22} />
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <nav className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-surface/60 px-4 py-8 backdrop-blur sm:flex">
        <span className="mb-10 px-3 text-lg font-semibold tracking-tight text-heading">Euresis</span>
        <ul className="flex flex-col gap-1">
          {ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-secondary hover:bg-surface-raised hover:text-heading",
                  )
                }
              >
                <Icon name={item.icon} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
