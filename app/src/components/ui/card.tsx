import * as React from "react";
import { cn } from "@/lib/utils";

/** Hairline card — borders, not shadows (Concept H geometry). */
function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-md border border-hairline-soft bg-card p-6 sm:p-7", className)}
      {...props}
    />
  );
}

function CardEyebrow({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("eyebrow", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn("text-xl font-semibold tracking-[-0.01em] text-ink", className)} {...props} />
  );
}

function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm leading-relaxed text-grey", className)} {...props} />;
}

export { Card, CardEyebrow, CardTitle, CardDescription };
