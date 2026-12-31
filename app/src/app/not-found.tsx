import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="frame flex min-h-[calc(100svh-24px)] flex-col items-start justify-center px-[var(--gutter)]">
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        404 — Off route
      </p>
      <h1 className="text-section mt-6">
        Wrong <span className="serif-accent text-[1.05em]">turn</span>
        <span
          aria-hidden
          className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
        />
      </h1>
      <p className="mt-5 max-w-md text-[15px] leading-relaxed text-body">
        This page does not exist yet. Head back to the start of the route.
      </p>
      <Button asChild className="mt-9">
        <Link href="/">Back home</Link>
      </Button>
    </main>
  );
}
