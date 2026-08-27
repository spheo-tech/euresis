import { Link } from "react-router";
import { Icon, type IconName } from "~/components/ui/Icon";
import { ROUTES } from "~/data/constants";

const STEPS: { title: string; body: string; icon: IconName }[] = [
  {
    title: "Add your résumé",
    body: "We read it once and build your profile. No long forms.",
    icon: "file",
  },
  {
    title: "We watch the market",
    body: "Jobs are collected and scored against you in the background.",
    icon: "search",
  },
  {
    title: "Apply in one tap",
    body: "Answers are drafted before you open the app. You review and send.",
    icon: "sparkle",
  },
];

export default function Home() {
  return (
    <main className="min-h-dvh">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <span className="text-lg font-semibold text-heading">Euresis</span>
        <Link
          to={ROUTES.login}
          className="text-sm font-medium text-secondary transition-colors hover:text-heading"
        >
          Sign in
        </Link>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 pt-8 pb-16 sm:px-8 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:pt-20">
        <div>
          <h1 className="text-4xl font-semibold leading-[1.1] sm:text-5xl lg:text-6xl">
            Stop searching.
            <br />
            <span className="text-primary">Start choosing.</span>
          </h1>

          <p className="mt-5 max-w-lg text-base text-secondary sm:text-lg">
            Euresis watches the job market for you, scores every opening against your profile, and
            has your application ready before you open it.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              to={ROUTES.register}
              className="inline-flex min-h-13 items-center justify-center rounded-xl bg-primary px-8 text-base font-medium text-on-primary transition-colors hover:bg-primary-strong"
            >
              Get started
            </Link>
            <Link
              to={ROUTES.login}
              className="inline-flex min-h-13 items-center justify-center rounded-xl border border-border px-8 text-base text-secondary transition-colors hover:border-primary/50 hover:text-heading"
            >
              I already have an account
            </Link>
          </div>
        </div>

        <ul className="mt-14 flex flex-col gap-3 lg:mt-0">
          {STEPS.map((step) => (
            <li
              key={step.title}
              className="flex gap-4 rounded-2xl border border-border bg-surface p-5"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-muted text-primary">
                <Icon name={step.icon} />
              </span>
              <div>
                <h2 className="text-sm font-medium text-heading">{step.title}</h2>
                <p className="mt-1 text-sm text-secondary">{step.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
