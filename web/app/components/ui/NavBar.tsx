import { NavLink } from "react-router";
import { cn } from "~/lib/cn";
import { ROUTES } from "~/data/constants";

const ITEMS = [
  { to: ROUTES.jobs, label: "Jobs", icon: "🔍" },
  { to: ROUTES.applications, label: "Applications", icon: "📋" },
  { to: ROUTES.settings, label: "Profile", icon: "👤" },
];

export function NavBar() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur sm:top-0 sm:bottom-auto sm:border-b sm:border-t-0">
      <ul className="mx-auto flex max-w-3xl">
        {ITEMS.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs sm:flex-row sm:gap-2 sm:text-sm",
                  isActive ? "text-primary" : "text-secondary hover:text-heading",
                )
              }
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
