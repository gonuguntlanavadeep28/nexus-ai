"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  {
    q: "Is NEXUS AI free for students?",
    a: "The platform is designed to start free, with a daily AI usage quota shown openly in the app. AI features are metered per user so costs stay predictable — you will always see how much you have used today (IST) before you hit a limit.",
  },
  {
    q: "Where does the college data come from?",
    a: "Every factual college statistic carries a source and a last-verified date. If we cannot verify a fee, ranking or placement figure, the card marks it “Not verified yet” instead of guessing. No invented numbers, ever.",
  },
  {
    q: "Are the AI scores real?",
    a: "Scores are AI-assessed estimates to guide your preparation — useful for tracking progress, not objective measurements. They are labelled that way everywhere they appear.",
  },
  {
    q: "Who is it built for?",
    a: "B.Tech and diploma students, engineering graduates, AI/ML and Computer Science students, and freshers preparing for their first role — with Indian education terminology, INR and Asia/Kolkata time throughout.",
  },
];

function Faq() {
  const [open, setOpen] = React.useState<number | null>(0);
  return (
    <div className="border-t border-hairline">
      {faqs.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className="border-b border-hairline-soft">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                id={`faq-button-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-16 w-full items-center justify-between gap-6 py-5 text-left text-lg font-semibold text-ink sm:text-xl"
              >
                {item.q}
                <Plus
                  aria-hidden
                  className={cn(
                    "size-6 shrink-0 text-lime transition-transform duration-[350ms] ease-[cubic-bezier(.22,1,.36,1)]",
                    isOpen && "rotate-45",
                  )}
                />
              </button>
            </h3>
            <div
              id={`faq-panel-${i}`}
              role="region"
              aria-labelledby={`faq-button-${i}`}
              hidden={!isOpen}
              className="max-w-3xl pb-7 text-[15px] leading-relaxed text-body"
            >
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { Faq };
