"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { addMilestone, toggleMilestone } from "@/lib/auth/profile-actions";
import type { AuthFormState } from "@/lib/auth/actions";
import type { LearningGoalRow } from "@/lib/supabase/types";

export function Milestones({ goals }: { goals: LearningGoalRow[] }) {
  const [state, formAction, pending] = React.useActionState<AuthFormState, FormData>(
    addMilestone,
    {},
  );
  return (
    <div>
      {goals.length ? (
        <ul className="space-y-2">
          {goals.map((goal) => {
            const done = goal.status === "completed";
            return (
              <li
                key={goal.id}
                className="flex items-center gap-3 rounded-inner border border-hairline-soft bg-card px-4 py-3"
              >
                <form action={toggleMilestone}>
                  <input type="hidden" name="id" value={goal.id} />
                  <input type="hidden" name="done" value={String(done)} />
                  <button
                    type="submit"
                    aria-label={done ? `Reopen ${goal.title}` : `Complete ${goal.title}`}
                    aria-pressed={done}
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-lime",
                      done
                        ? "border-lime bg-lime text-on-lime"
                        : "border-hairline text-transparent hover:border-lime/70",
                    )}
                  >
                    <Check className="size-4" aria-hidden />
                  </button>
                </form>
                <span className={cn("min-w-0 flex-1 text-[15px]", done ? "text-grey line-through" : "text-ink")}>
                  {goal.title}
                </span>
                {goal.target_date ? <span className="meta shrink-0">{goal.target_date}</span> : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm leading-relaxed text-grey">
          No milestones yet. Add your first learning milestone — for example,
          “Finish arrays and strings practice”.
        </p>
      )}
      {state.error ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          event.currentTarget.reset();
          React.startTransition(() => formAction(formData));
        }}
        className="mt-5 flex flex-wrap items-end gap-3"
      >
        <div className="min-w-56 flex-1">
          <Label htmlFor="milestone-title">New milestone</Label>
          <Input id="milestone-title" name="title" placeholder="What will you finish next?" aria-invalid={!!state.fieldErrors?.title} />
          <FieldError>{state.fieldErrors?.title}</FieldError>
        </div>
        <div>
          <Label htmlFor="milestone-date">Target date</Label>
          <Input id="milestone-date" name="targetDate" type="date" className="w-auto" />
        </div>
        <Button type="submit" size="sm" loading={pending}>
          Add milestone
        </Button>
      </form>
    </div>
  );
}
