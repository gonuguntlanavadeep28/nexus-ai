"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validations/auth";
import {
  requestPasswordReset,
  updatePassword,
  type AuthFormState,
} from "@/lib/auth/actions";

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="text-[clamp(38px,6vw,56px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
      {children}
      <span
        aria-hidden
        className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
      />
    </h1>
  );
}

function Notices({ state }: { state: AuthFormState }) {
  return (
    <>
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
    </>
  );
}

function useValidatedAction(
  action: (prev: AuthFormState, formData: FormData) => Promise<AuthFormState>,
  validate: (formData: FormData) => Record<string, string> | null,
) {
  const [state, formAction, pending] = React.useActionState<AuthFormState, FormData>(action, {});
  const [clientErrors, setClientErrors] = React.useState<Record<string, string>>({});
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const fieldErrors = validate(formData);
    if (fieldErrors) {
      setClientErrors(fieldErrors);
      return;
    }
    setClientErrors({});
    React.startTransition(() => formAction(formData));
  }
  return { state, pending, onSubmit, errors: { ...state.fieldErrors, ...clientErrors } };
}

function errorsFrom(result: { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } }) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}

export function ForgotPasswordForm({ configured }: { configured: boolean }) {
  const { state, pending, onSubmit, errors } = useValidatedAction(
    requestPasswordReset,
    (formData) => {
      const result = forgotPasswordSchema.safeParse({
        email: String(formData.get("email") ?? ""),
      });
      return result.success ? null : errorsFrom(result);
    },
  );
  return (
    <div className="w-full max-w-md">
      {!configured ? (
        <Badge variant="sample" className="mb-6">
          Accounts not connected yet
        </Badge>
      ) : null}
      <Heading>
        Reset your <span className="serif-accent text-[1.05em]">password</span>
      </Heading>
      <p className="mt-4 text-[15px] leading-relaxed text-grey">
        Enter your account email and we will send a secure reset link.
      </p>
      <Notices state={state} />
      <form onSubmit={onSubmit} noValidate className="mt-10 space-y-5">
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
        <Button type="submit" loading={pending} className="w-full justify-between">
          Send reset link
        </Button>
      </form>
      <p className="mt-8 text-sm text-grey">
        Remembered it?{" "}
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-lime decoration-2 underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm({
  configured,
  hasSession,
}: {
  configured: boolean;
  hasSession: boolean;
}) {
  const { state, pending, onSubmit, errors } = useValidatedAction(updatePassword, (formData) => {
    const result = resetPasswordSchema.safeParse({
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });
    return result.success ? null : errorsFrom(result);
  });
  return (
    <div className="w-full max-w-md">
      {!configured ? (
        <Badge variant="sample" className="mb-6">
          Accounts not connected yet
        </Badge>
      ) : null}
      <Heading>
        Choose a new <span className="serif-accent text-[1.05em]">password</span>
      </Heading>
      <p className="mt-4 text-[15px] leading-relaxed text-grey">
        {configured && !hasSession
          ? "Open the reset link from your email to continue. If it expired, request a new one."
          : "At least 8 characters. You will stay signed in on this device."}
      </p>
      <Notices state={state} />
      <form onSubmit={onSubmit} noValidate className="mt-10 space-y-5">
        <div>
          <Label htmlFor="password">New password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            aria-invalid={!!errors.password}
          />
          <FieldError>{errors.password}</FieldError>
        </div>
        <div>
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat your new password"
            aria-invalid={!!errors.confirmPassword}
          />
          <FieldError>{errors.confirmPassword}</FieldError>
        </div>
        <Button type="submit" loading={pending} className="w-full justify-between">
          Update password
        </Button>
      </form>
      <p className="mt-8 text-sm text-grey">
        Need a new link?{" "}
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-lime decoration-2 underline-offset-4"
        >
          Request reset link
        </Link>
      </p>
    </div>
  );
}
