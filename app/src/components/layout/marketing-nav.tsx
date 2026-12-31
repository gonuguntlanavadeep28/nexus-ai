"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/#features", label: "Platform" },
  { href: "/#students", label: "For Students" },
  { href: "/colleges", label: "Colleges" },
  { href: "/#about", label: "About" },
];

/** Marketing nav: minimal links + one CTA. Motion animates the mobile menu
 *  only (component interaction); GSAP never touches this element. */
function MarketingNav() {
  const [open, setOpen] = React.useState(false);
  const reduce = useReducedMotion();
  return (
    <header className="relative z-20 flex items-center justify-between gap-5 py-6">
      <Logo subline />
      <nav aria-label="Primary" className="hidden items-center gap-10 lg:flex">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="py-3 text-[15px] text-body transition-colors duration-[260ms] hover:text-ink"
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-3 sm:gap-6">
        <Link
          href="/login"
          className="hidden py-3 text-[15px] text-body transition-colors hover:text-ink sm:block"
        >
          Sign in
        </Link>
        <Button
          asChild
          variant="ghost"
          size="plain"
          arrow={false}
          className="hidden sm:inline-flex"
        >
          <Link href="/register">Join the waitlist ↗</Link>
        </Button>
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
          className="grid size-11 place-items-center rounded-full border border-hairline text-ink lg:hidden"
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.nav
            aria-label="Mobile"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduce ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 top-full rounded-md border border-hairline bg-card-2 p-3 shadow-[var(--shadow-float)] lg:hidden"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center rounded-sm px-4 text-base text-body hover:bg-white/[0.05] hover:text-ink"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-hairline-soft pt-3">
              <Button asChild variant="ghost" size="plain" arrow={false} className="flex-1">
                <Link href="/login" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
              </Button>
              <Button asChild variant="lime" size="sm" className="flex-1">
                <Link href="/register" onClick={() => setOpen(false)}>
                  Start free
                </Link>
              </Button>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

export { MarketingNav };
