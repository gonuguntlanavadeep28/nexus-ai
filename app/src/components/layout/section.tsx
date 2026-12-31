import * as React from "react";
import { cn } from "@/lib/utils";

/** Section formula: eyebrow → huge heading (one italic accent) → content. */
function Section({
  id,
  eyebrow,
  heading,
  children,
  className,
}: {
  id?: string;
  eyebrow: string;
  heading: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("section-y gutter-x relative", className)}>
      <div className="mb-10 sm:mb-16" data-reveal>
        <p className="eyebrow mb-5">
          <span className="text-lime" aria-hidden>
            ●
          </span>{" "}
          {eyebrow}
        </p>
        <h2 className="text-section max-w-[14ch]">{heading}</h2>
      </div>
      {children}
    </section>
  );
}

function Accent({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="serif-accent text-[1.05em]">{children}</span>
      <span
        aria-hidden
        className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
      />
    </>
  );
}

export { Section, Accent };
