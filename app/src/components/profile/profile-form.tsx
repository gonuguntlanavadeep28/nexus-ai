"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  EDUCATION_LEVELS,
  INDIAN_STATES,
  PROFILE_STEPS,
  profileSchema,
} from "@/lib/validations/profile";
import { saveProfile } from "@/lib/auth/profile-actions";
import type { AuthFormState } from "@/lib/auth/actions";
import type { ProfileFormInitial } from "@/lib/profile-initial";

const selectClasses =
  "min-h-12 w-full appearance-none rounded-pill border border-hairline bg-card px-5 text-[15px] text-ink transition-colors duration-[260ms] outline-none hover:border-white/25 focus:border-lime/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime aria-invalid:border-danger";

function TagInput({
  id,
  name,
  label,
  hint,
  values,
  onChange,
  error,
  placeholder,
}: {
  id: string;
  name: string;
  label: string;
  hint: string;
  values: string[];
  onChange: (values: string[]) => void;
  error?: string;
  placeholder: string;
}) {
  const [draft, setDraft] = React.useState("");
  function add(raw: string) {
    const items = raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .filter((item) => !values.some((v) => v.toLowerCase() === item.toLowerCase()));
    if (items.length) onChange([...values, ...items]);
    setDraft("");
  }
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          placeholder={placeholder}
          aria-invalid={!!error}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add(draft);
            }
          }}
          onBlur={() => draft.trim() && add(draft)}
        />
        <Button
          type="button"
          variant="ghost"
          size="plain"
          arrow={false}
          className="shrink-0"
          onClick={() => add(draft)}
        >
          Add
        </Button>
      </div>
      <p className="mt-2 text-sm text-grey">{hint}</p>
      {values.length ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${label} selected`}>
          {values.map((value) => (
            <li key={value}>
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-pill border border-hairline bg-card-2 pr-1.5 pl-4 text-sm text-ink">
                {value}
                <button
                  type="button"
                  aria-label={`Remove ${value}`}
                  className="grid size-7 place-items-center rounded-full text-grey transition-colors hover:bg-white/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-lime"
                  onClick={() => onChange(values.filter((v) => v !== value))}
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </span>
              <input type="hidden" name={name} value={value} />
            </li>
          ))}
        </ul>
      ) : null}
      <FieldError>{error}</FieldError>
    </div>
  );
}

/**
 * Multi-step onboarding / profile editor (Operate mode). Client validation
 * gives fast feedback per step; the server action re-validates everything
 * with the same Zod schema and writes with the session user's id only.
 * When Supabase is not configured the form still validates, and saving
 * honestly reports that nothing was stored.
 */
export function ProfileForm({
  mode,
  configured,
  initial,
}: {
  mode: "onboarding" | "profile";
  configured: boolean;
  initial: ProfileFormInitial;
}) {
  const [step, setStep] = React.useState(0);
  const [tags, setTags] = React.useState({
    skills: initial.skills,
    interests: initial.interests,
    preferredRoles: initial.preferredRoles,
  });
  const [clientErrors, setClientErrors] = React.useState<Record<string, string>>({});
  const [state, formAction, pending] = React.useActionState<AuthFormState, FormData>(
    saveProfile,
    {},
  );
  const formRef = React.useRef<HTMLFormElement>(null);
  const errors = { ...state.fieldErrors, ...clientErrors };
  const isLast = step === PROFILE_STEPS.length - 1;

  function collect(form: HTMLFormElement) {
    const formData = new FormData(form);
    // Tag values live in state; hidden inputs already carry them, but set
    // explicitly so validation and submission always agree.
    for (const key of ["skills", "interests", "preferredRoles"] as const) {
      formData.delete(key);
      tags[key].forEach((value) => formData.append(key, value));
    }
    return formData;
  }

  function validateStep(formData: FormData, stepIndex: number) {
    const result = profileSchema.safeParse({
      fullName: String(formData.get("fullName") ?? ""),
      educationLevel: String(formData.get("educationLevel") ?? ""),
      degree: String(formData.get("degree") ?? ""),
      branch: String(formData.get("branch") ?? ""),
      college: String(formData.get("college") ?? ""),
      state: String(formData.get("state") ?? ""),
      graduationYear: String(formData.get("graduationYear") ?? ""),
      sscPercentage: String(formData.get("sscPercentage") ?? ""),
      intermediatePercentage: String(formData.get("intermediatePercentage") ?? ""),
      marksValue: String(formData.get("marksValue") ?? ""),
      marksUnit: String(formData.get("marksUnit") ?? "percent"),
      skills: formData.getAll("skills").map(String),
      interests: formData.getAll("interests").map(String),
      preferredRoles: formData.getAll("preferredRoles").map(String),
      careerGoal: String(formData.get("careerGoal") ?? ""),
      weeklyHours: String(formData.get("weeklyHours") ?? ""),
    });
    if (result.success) return {};
    const stepFields = new Set<string>(PROFILE_STEPS[stepIndex]?.fields ?? []);
    const fieldErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (stepFields.has(key)) fieldErrors[key] ??= issue.message;
    }
    return fieldErrors;
  }

  function onNext() {
    if (!formRef.current) return;
    const fieldErrors = validateStep(collect(formRef.current), step);
    setClientErrors(fieldErrors);
    if (Object.keys(fieldErrors).length === 0) setStep((s) => Math.min(s + 1, 2));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = collect(event.currentTarget);
    // Validate every step; jump to the first step with an error.
    for (let index = 0; index < PROFILE_STEPS.length; index += 1) {
      const fieldErrors = validateStep(formData, index);
      if (Object.keys(fieldErrors).length > 0) {
        setClientErrors(fieldErrors);
        setStep(index);
        return;
      }
    }
    setClientErrors({});
    React.startTransition(() => formAction(formData));
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        {mode === "onboarding" ? "Student onboarding" : "Your profile"}
      </p>
      <h1 className="mt-5 text-[clamp(38px,5.4vw,68px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
        {mode === "onboarding" ? (
          <>
            Tell us where you <span className="serif-accent text-[1.05em]">stand</span>
          </>
        ) : (
          <>
            Edit your <span className="serif-accent text-[1.05em]">profile</span>
          </>
        )}
        <span
          aria-hidden
          className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
        />
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-body">
        Your marks, skills and goals shape your roadmap and recommendations. This
        information is private — only you can read or change it.
      </p>
      {!configured ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Badge variant="sample">Accounts not connected yet</Badge>
          <p className="text-sm text-grey">
            Preview the form — saving activates once Supabase is connected. Nothing you type
            here is stored.
          </p>
        </div>
      ) : null}
      {state.error ? (
        <p role="alert" className="mt-6 rounded-card border border-hairline bg-card px-5 py-4 text-sm text-danger">
          {state.error}
        </p>
      ) : null}

      <ol className="mt-10 flex flex-wrap gap-2" aria-label="Onboarding progress">
        {PROFILE_STEPS.map((entry, index) => (
          <li key={entry.id}>
            <button
              type="button"
              aria-current={index === step ? "step" : undefined}
              onClick={() => setStep(index)}
              className={cn(
                "min-h-11 rounded-pill border px-5 text-sm transition-colors duration-[260ms] focus-visible:outline-2 focus-visible:outline-lime",
                index === step
                  ? "border-ink bg-ink font-semibold text-[#0a0a0a]"
                  : "border-hairline text-body hover:border-white/35 hover:text-ink",
              )}
            >
              /0{index + 1} {entry.title}
            </button>
          </li>
        ))}
      </ol>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-8">
        {/* Step 1 — education */}
        <fieldset hidden={step !== 0} className="space-y-5">
          <legend className="sr-only">Your education</legend>
          <div>
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" name="fullName" autoComplete="name" defaultValue={initial.fullName} placeholder="Your full name" aria-invalid={!!errors.fullName} />
            <FieldError>{errors.fullName}</FieldError>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="educationLevel">Education level</Label>
              <select id="educationLevel" name="educationLevel" defaultValue={initial.educationLevel} className={selectClasses} aria-invalid={!!errors.educationLevel}>
                <option value="">Select level</option>
                {EDUCATION_LEVELS.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </select>
              <FieldError>{errors.educationLevel}</FieldError>
            </div>
            <div>
              <Label htmlFor="graduationYear">Graduation year</Label>
              <Input id="graduationYear" name="graduationYear" inputMode="numeric" defaultValue={initial.graduationYear} placeholder="2028" aria-invalid={!!errors.graduationYear} />
              <FieldError>{errors.graduationYear}</FieldError>
            </div>
            <div>
              <Label htmlFor="degree">Degree</Label>
              <Input id="degree" name="degree" defaultValue={initial.degree} placeholder="B.Tech" aria-invalid={!!errors.degree} />
              <FieldError>{errors.degree}</FieldError>
            </div>
            <div>
              <Label htmlFor="branch">Branch</Label>
              <Input id="branch" name="branch" defaultValue={initial.branch} placeholder="Computer Science" aria-invalid={!!errors.branch} />
              <FieldError>{errors.branch}</FieldError>
            </div>
            <div>
              <Label htmlFor="college">College</Label>
              <Input id="college" name="college" defaultValue={initial.college} placeholder="Your college name" aria-invalid={!!errors.college} />
              <FieldError>{errors.college}</FieldError>
            </div>
            <div>
              <Label htmlFor="state">State</Label>
              <select id="state" name="state" defaultValue={initial.state} className={selectClasses} aria-invalid={!!errors.state}>
                <option value="">Select state</option>
                {INDIAN_STATES.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
              <FieldError>{errors.state}</FieldError>
            </div>
          </div>
        </fieldset>

        {/* Step 2 — marks */}
        <fieldset hidden={step !== 1} className="space-y-5">
          <legend className="sr-only">Your marks</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="sscPercentage">SSC percentage</Label>
              <Input id="sscPercentage" name="sscPercentage" inputMode="decimal" defaultValue={initial.sscPercentage} placeholder="0–100" aria-invalid={!!errors.sscPercentage} />
              <FieldError>{errors.sscPercentage}</FieldError>
            </div>
            <div>
              <Label htmlFor="intermediatePercentage">Intermediate percentage</Label>
              <Input id="intermediatePercentage" name="intermediatePercentage" inputMode="decimal" defaultValue={initial.intermediatePercentage} placeholder="0–100" aria-invalid={!!errors.intermediatePercentage} />
              <FieldError>{errors.intermediatePercentage}</FieldError>
            </div>
            <div>
              <Label htmlFor="marksValue">B.Tech percentage or CGPA</Label>
              <Input id="marksValue" name="marksValue" inputMode="decimal" defaultValue={initial.marksValue} placeholder="e.g. 82.5 or 8.4" aria-invalid={!!errors.marksValue} />
              <FieldError>{errors.marksValue}</FieldError>
            </div>
            <div>
              <Label htmlFor="marksUnit">Marks unit</Label>
              <select id="marksUnit" name="marksUnit" defaultValue={initial.marksUnit} className={selectClasses}>
                <option value="percent">Percentage (%)</option>
                <option value="cgpa">CGPA (0–10)</option>
              </select>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-grey">
            Marks stay private and are never shown to other students. Leave a field blank if
            it does not apply yet.
          </p>
        </fieldset>

        {/* Step 3 — direction */}
        <fieldset hidden={step !== 2} className="space-y-6">
          <legend className="sr-only">Your direction</legend>
          <TagInput
            id="skills-input"
            name="skills"
            label="Technical skills"
            hint="Press Enter or comma to add. At least one skill, up to 30."
            values={tags.skills}
            onChange={(skills) => setTags((t) => ({ ...t, skills }))}
            error={errors.skills}
            placeholder="Python, React, SQL…"
          />
          <TagInput
            id="interests-input"
            name="interests"
            label="Career interests"
            hint="What excites you? Up to 15."
            values={tags.interests}
            onChange={(interests) => setTags((t) => ({ ...t, interests }))}
            error={errors.interests}
            placeholder="AI/ML, Web development…"
          />
          <TagInput
            id="preferredRoles-input"
            name="preferredRoles"
            label="Preferred job roles"
            hint="Roles you are aiming for. Up to 10."
            values={tags.preferredRoles}
            onChange={(preferredRoles) => setTags((t) => ({ ...t, preferredRoles }))}
            error={errors.preferredRoles}
            placeholder="SDE, Data analyst…"
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="careerGoal">Career goal</Label>
              <Input id="careerGoal" name="careerGoal" defaultValue={initial.careerGoal} placeholder="e.g. Product-based SDE role" aria-invalid={!!errors.careerGoal} />
              <FieldError>{errors.careerGoal}</FieldError>
            </div>
            <div>
              <Label htmlFor="weeklyHours">Learning hours per week</Label>
              <Input id="weeklyHours" name="weeklyHours" inputMode="numeric" defaultValue={initial.weeklyHours} placeholder="e.g. 10" aria-invalid={!!errors.weeklyHours} />
              <FieldError>{errors.weeklyHours}</FieldError>
            </div>
          </div>
        </fieldset>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          {step > 0 ? (
            <Button type="button" variant="ghost" size="plain" arrow={false} onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          ) : null}
          {!isLast ? (
            <Button type="button" onClick={onNext}>
              Continue
            </Button>
          ) : (
            <Button type="submit" loading={pending}>
              {mode === "onboarding" ? "Finish onboarding" : "Save profile"}
            </Button>
          )}
          <p className="meta ml-auto">
            Step {step + 1} of {PROFILE_STEPS.length}
          </p>
        </div>
      </form>
    </div>
  );
}
