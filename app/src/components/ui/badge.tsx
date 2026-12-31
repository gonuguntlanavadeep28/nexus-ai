import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex min-h-8 items-center gap-1.5 rounded-pill border px-3.5 text-[13px] whitespace-nowrap",
  {
    variants: {
      variant: {
        chip: "border-hairline text-body transition-colors duration-[260ms] hover:border-lime/60 hover:text-ink",
        sample:
          "border-lime/40 font-mono text-[10px] tracking-[0.14em] text-lime uppercase before:size-1.5 before:rounded-full before:bg-lime before:content-['']",
        unverified:
          "border-unverified/40 font-mono text-[10px] tracking-[0.14em] text-unverified uppercase",
        lime: "border-transparent bg-lime font-mono text-[10px] font-semibold tracking-[0.14em] text-on-lime uppercase",
        outline: "border-hairline text-grey",
      },
    },
    defaultVariants: { variant: "chip" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
