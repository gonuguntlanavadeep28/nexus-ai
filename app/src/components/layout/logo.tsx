import Link from "next/link";
import { cn } from "@/lib/utils";

function Logo({ subline = false, className }: { subline?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-block leading-none", className)}
      aria-label="NEXUS AI home"
    >
      <span className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">
        NEXUS AI<span className="text-lime">.</span>
      </span>
      {subline ? (
        <span className="mt-1.5 block font-mono text-[9px] tracking-[0.22em] text-grey uppercase">
          AI career platform
          <br />
          for Indian students
        </span>
      ) : null}
    </Link>
  );
}

export { Logo };
