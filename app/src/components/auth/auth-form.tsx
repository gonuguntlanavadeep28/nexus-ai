"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { signIn, signUp, type AuthFormState } from "@/lib/auth/actions";

/**
 * Phase 06 auth form: real Supabase Auth via server actions (server
 * re-validates with Zod; session in SSR cookies). When Supabase env vars
 * are absent the server action returns the honest not-connected message —
 * no fake success, nothing stored.
 */
function AuthForm({
  mode,
  configured,
  next,
  initialError,
}: {
  mode: "login" | "register";
  configured: boolean;
  next?: string;
  initialError?: string;
}) {
  const isRegister = mode === "register";
  const [state, formAction, pending] = React.useActionState<AuthFormState, FormData>(
    isRegister ? signUp : signIn,
    {},
  );
  const [clientErrors, setClientErrors] = React.useState<Record<string, string>>({});
  const errors = { ...state.fieldErrors, ...clientErrors };

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };
    const result = isRegister ? registerSchema.safeParse(values) : loginSchema.safeParse(values);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "form");
        fieldErrors[key] ??= issue.message;
      }
      setClientErrors(fieldErrors);
      return;
    }
    setClientErrors({});
    React.startTransition(() => formAction(formData));
  }

  return (
    <div className="w-full max-w-md">
      {!configured ? (
        <Badge variant="sample" className="mb-6">
          Accounts not connected yet
        </Badge>
      ) : null}
      <h1 className="text-[clamp(38px,6vw,56px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
        {isRegister ? (
          <>
            Start your <span className="serif-accent text-[1.05em]">journey</span>
            <span
              aria-hidden
              className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
            />
          </>
        ) : (
          <>
            Welcome <span className="serif-accent text-[1.05em]">back</span>
            <span
              aria-hidden
              className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
            />
          </>
        )}
      </h1>
      <p className="mt-4 text-[15px] leading-relaxed text-grey">
        {isRegister
          ? "Create your student account to build your roadmap."
          : "Sign in to continue your roadmap."}
        {!configured
          ? " Account access activates once the Supabase project is connected."
          : ""}
      </p>

      {initialError ? (
        <p role="alert" className="mt-6 rounded-card border border-hairline bg-card px-5 py-4 text-sm text-danger">
          {initialError}
        </p>
      ) : null}
      {state.error ? (
        <p role="alert" className="mt-6 rounded-card border border-hairline bg-card px-5 py-4 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p role="status" className="mt-6 rounded-card border border-hairline bg-card px-5 py-4 text-sm text-ink">
          {state.message}
        </p>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="mt-10 space-y-5">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        {isRegister ? (
          <div>
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              aria-invalid={!!errors.name}
            />
            <FieldError>{errors.name}</FieldError>
          </div>
        ) : null}
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu"
            aria-invalid={!!errors.email}
          />
          <FieldError>{errors.email}</FieldError>
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder="At least 8 characters"
            aria-invalid={!!errors.password}
          />
          <FieldError>{errors.password}</FieldError>
        </div>
        {!isRegister ? (
          <p className="text-right">
            <Link
              href="/forgot-password"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-ink underline decoration-lime decoration-2 underline-offset-4"
            >
              Forgot password?
            </Link>
          </p>
        ) : null}
        <Button type="submit" loading={pending} className="w-full justify-between">
          {isRegister ? "Create account" : "Sign in"}
        </Button>
      </form>
      <p className="mt-8 text-sm text-grey">
        {isRegister ? "Already have an account? " : "New to NEXUS AI? "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-lime decoration-2 underline-offset-4"
        >
          {isRegister ? "Sign in" : "Start free"}
        </Link>
      </p>
    </div>
  );
}

export { AuthForm };
