import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { useRegister } from "~/api/auth";
import { ResumeDropzone } from "~/components/onboarding/ResumeDropzone";
import { Button } from "~/components/ui/Button";
import { InputField } from "~/components/ui/Field";
import { MIN_PASSWORD_LENGTH, ROUTES } from "~/data/constants";
import { ApiError } from "~/lib/api-client";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(MIN_PASSWORD_LENGTH, `At least ${MIN_PASSWORD_LENGTH} characters`),
});

type FormValues = z.infer<typeof schema>;

export default function Register() {
  const navigate = useNavigate();
  const [resume, setResume] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState<string>();
  const [submitError, setSubmitError] = useState<string>();

  const register = useRegister();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async (values) => {
    if (!resume) {
      setResumeError("Upload your résumé to continue");
      return;
    }

    setResumeError(undefined);
    setSubmitError(undefined);

    try {
      await register.mutateAsync({ ...values, resume });
      navigate(ROUTES.parsing);
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : "Could not create your account. Try again.",
      );
    }
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <header className="mb-7">
        <h1 className="text-2xl font-semibold">Start with your résumé</h1>
        <p className="mt-1.5 text-sm text-secondary">
          We read it once and build your profile. You review everything before it goes live.
        </p>
      </header>

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <ResumeDropzone file={resume} onSelect={setResume} error={resumeError} />

        <InputField
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={form.formState.errors.email?.message}
          {...form.register("email")}
        />

        <InputField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 10 characters"
          error={form.formState.errors.password?.message}
          {...form.register("password")}
        />

        {submitError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {submitError}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={register.isPending}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-secondary">
        Already have an account{" "}
        <Link to={ROUTES.login} className="font-medium text-primary">
          Sign in
        </Link>
      </p>
    </main>
  );
}
