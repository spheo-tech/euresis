import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { useRegister } from "~/api/auth";
import { AuthAside } from "~/components/ui/auth-aside";
import { AuthShell } from "~/components/ui/auth-shell";
import { Button } from "~/components/ui/button";
import { InputField } from "~/components/ui/field";
import { Steps } from "~/components/ui/layout";
import { MIN_PASSWORD_LENGTH, ONBOARDING_STEPS, ROUTES } from "~/data/constants";
import { registerSchema, type RegisterValues } from "~/schemas/auth";
import { useSubmitFeedback } from "~/hooks/use-submit-feedback";

export default function Register() {
  const navigate = useNavigate();
  const { submitError, clear, fail, succeed } = useSubmitFeedback(
    "Could not create your account. Try again.",
  );

  const register = useRegister();
  const form = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const onSubmit = form.handleSubmit(async (values) => {
    clear();
    try {
      await register.mutateAsync(values);
      succeed("Account created");
      navigate(ROUTES.resume);
    } catch (error) {
      fail(error);
    }
  });

  return (
    <AuthShell
      title="Create your account"
      subtitle="Takes a minute. You will add your résumé next."
      aside={<AuthAside headline="Start where the market already is." />}
      footer={
        <p className="text-center text-sm text-secondary">
          Already have an account{" "}
          <Link to={ROUTES.login} className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <Steps steps={ONBOARDING_STEPS} current={0} />

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <InputField
          label="Full name"
          autoComplete="name"
          placeholder="Ada Lovelace"
          error={form.formState.errors.fullName?.message}
          {...form.register("fullName")}
        />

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
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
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
    </AuthShell>
  );
}
