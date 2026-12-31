import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Concept H CTA anatomy: white pill + black inset arrow chip (rotates on
 * hover) + duplicated-label rollover. Lime and ghost/hairline variants.
 * Rollover/hover are CSS-only; Motion never animates this element.
 */
const buttonVariants = cva(
  "group inline-flex items-center justify-center gap-3 rounded-pill font-semibold whitespace-nowrap transition-[transform,background-color,border-color,color] duration-[260ms] ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-ink text-[#0a0a0a] hover:bg-white",
        lime: "bg-lime text-on-lime hover:bg-[#d8ff4d]",
        ghost:
          "border border-hairline bg-transparent font-medium text-ink hover:border-white/40 hover:bg-white/[0.04]",
        subtle: "bg-card-2 text-ink border border-hairline-soft hover:bg-[#1e1e1e]",
      },
      size: {
        default: "min-h-14 py-2 pr-2 pl-7 text-base",
        sm: "min-h-11 py-1.5 pr-1.5 pl-5 text-sm",
        lg: "min-h-16 py-2 pr-2 pl-8 text-lg",
        plain: "min-h-11 px-6 text-sm",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Show the inset arrow chip + label rollover (default for primary/lime). */
  arrow?: boolean;
  loading?: boolean;
}

function Button({
  className,
  variant,
  size,
  asChild = false,
  arrow,
  loading = false,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const showArrow = arrow ?? (variant === "primary" || variant === "lime" || !variant);
  const Comp = asChild ? Slot : "button";
  // asChild: label text lives inside the child element (e.g. <Link>Start</Link>);
  // extract it so we never nest interactive elements.
  const childLabel =
    asChild && React.isValidElement(children)
      ? (children as React.ReactElement<{ children?: React.ReactNode }>).props.children
      : children;
  const label = typeof childLabel === "string" ? childLabel : null;
  const content = (
    <>
      {loading ? (
        <Loader2 className="size-5 animate-spin" aria-hidden />
      ) : showArrow && label ? (
        <span className="roll" aria-hidden>
          <span>{label}</span>
          <span>{label}</span>
        </span>
      ) : label ? (
        label
      ) : (
        childLabel
      )}
      {showArrow && !loading ? (
        <span
          aria-hidden
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full transition-transform duration-[260ms] ease-[cubic-bezier(.22,1,.36,1)] group-hover:rotate-45",
            size === "sm" && "size-8",
            variant === "lime" ? "bg-[#0a0a0a] text-lime" : "bg-[#0a0a0a] text-ink",
          )}
        >
          <ArrowUpRight className="size-[18px]" />
        </span>
      ) : null}
      {showArrow && label ? <span className="sr-only">{label}</span> : null}
    </>
  );
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild && React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<{ children?: React.ReactNode }>, {
            children: content,
          })
        : content}
    </Comp>
  );
}

export { Button, buttonVariants };
