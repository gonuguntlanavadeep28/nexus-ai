"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-svh max-w-3xl items-center px-5">
      <ErrorState
        className="w-full"
        description="An unexpected error occurred. Try again — if it keeps happening, it is a bug on our side, not yours."
        action={
          <Button size="sm" onClick={reset}>
            Try again
          </Button>
        }
      />
    </main>
  );
}
