import { Link } from "react-router";
import { ROUTES } from "~/data/constants";

const STEPS = [
  { title: "Upload your résumé", body: "We read it once and build your profile. No long forms." },
  { title: "We watch the market", body: "Jobs are collected and scored against you in the background." },
  { title: "Apply in one tap", body: "Answers are drafted before you open the app. You review and send." },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12">
      <h1 className="text-3xl font-semibold leading-tight">
        Stop searching.
        <br />
        <span className="text-primary">Start choosing.</span>
      </h1>

      <p className="mt-3 text-sm text-secondary">
        Euresis watches the job market for you, scores every opening against your profile, and has
        your application ready before you open it.
      </p>

      <ul className="mt-8 flex flex-col gap-5">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-muted text-xs font-semibold text-primary">
              {index + 1}
            </span>
            <div>
              <h2 className="text-sm font-medium text-heading">{step.title}</h2>
              <p className="mt-0.5 text-sm text-secondary">{step.body}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-col gap-3">
        <Link
          to={ROUTES.register}
          className="inline-flex min-h-13 items-center justify-center rounded-xl bg-primary px-6 text-base font-medium text-on-primary"
        >
          Get started
        </Link>
        <Link
          to={ROUTES.login}
          className="inline-flex min-h-13 items-center justify-center rounded-xl border border-border px-6 text-base text-secondary"
        >
          I already have an account
        </Link>
      </div>
    </main>
  );
}
