import { Icon } from "~/components/ui/Icon";
import { AUTH_HIGHLIGHTS } from "~/data/marketing";

export function AuthAside({ headline }: { headline: string }) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -left-24 size-[26rem] rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -bottom-40 size-[30rem] rounded-full bg-primary/6 blur-3xl"
      />

      <div className="relative max-w-sm">
        <h2 className="text-3xl font-semibold leading-tight tracking-tight text-heading">
          {headline}
        </h2>

        <ul className="mt-9 flex flex-col gap-5">
          {AUTH_HIGHLIGHTS.map((item) => (
            <li key={item.title} className="flex gap-3.5">
              <span className="ring-primary-soft mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-muted text-primary">
                <Icon name={item.icon} size={17} />
              </span>
              <div>
                <p className="text-sm font-medium text-heading">{item.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{item.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
