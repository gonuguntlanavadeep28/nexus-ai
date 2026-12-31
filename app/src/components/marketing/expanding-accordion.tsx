"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type Feature = {
  index: string;
  letter: string;
  title: string;
  description: string;
  chips: string[];
};

/**
 * Expanding accordion /01–/04 (signature interaction). Flex-grow transition
 * (650ms, Concept H timing); hover, click and keyboard focus expand a panel.
 * Stacks vertically on mobile. CSS owns this animation — GSAP/Motion do not
 * animate the same properties.
 */
function ExpandingAccordion({ features }: { features: Feature[] }) {
  const [active, setActive] = React.useState(0);
  return (
    <div>
      <div
        className="flex flex-col gap-2.5 lg:min-h-[460px] lg:flex-row"
        role="tablist"
        aria-label="Platform features"
      >
        {features.map((f, i) => {
          const isActive = i === active;
          return (
            <article
              key={f.index}
              role="tab"
              tabIndex={0}
              aria-selected={isActive}
              aria-label={`${f.title}. Press Enter to expand.`}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
              onFocus={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActive(i);
                }
              }}
              className={cn(
                "relative min-w-0 cursor-pointer overflow-hidden rounded-lg border p-7 text-left transition-[flex,background-color] duration-[650ms] ease-[cubic-bezier(.22,1,.36,1)]",
                isActive
                  ? "border-hairline bg-card-2 lg:flex-[3.2]"
                  : "border-hairline-soft bg-card lg:flex-1",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -right-2 -bottom-8 text-[150px] leading-none font-extrabold text-white/[0.05] transition-opacity duration-[350ms]",
                  isActive ? "opacity-100" : "opacity-0 lg:opacity-40",
                )}
              >
                {f.letter}
              </span>
              <p className="font-mono text-xs text-grey">/{f.index}</p>
              <h3
                className={cn(
                  "mt-14 font-semibold tracking-[-0.01em] whitespace-nowrap text-ink transition-[font-size] duration-[350ms] lg:mt-24",
                  isActive ? "text-[28px]" : "text-xl",
                )}
              >
                {f.title}
              </h3>
              <div
                className={cn(
                  "transition-opacity duration-[350ms]",
                  isActive ? "opacity-100" : "lg:pointer-events-none lg:opacity-0",
                )}
              >
                <p className="mt-3 max-w-[42ch] text-[15px] leading-relaxed text-body">
                  {f.description}
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {f.chips.map((chip) => (
                    <Badge key={chip} variant="chip">
                      {chip}
                    </Badge>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className="meta mt-5">Hover, tap or focus a panel to expand · Sample interface</p>
    </div>
  );
}

export { ExpandingAccordion };
