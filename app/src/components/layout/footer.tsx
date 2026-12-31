import Link from "next/link";
import { Badge } from "@/components/ui/badge";

const columns = [
  {
    title: "Platform",
    links: ["AI Resume Studio", "Smart Skill Path", "Mock Interviews", "College Research"],
  },
  { title: "Students", links: ["How it works", "Questions", "Sign in", "Start free"] },
];

/** Footer as a designed closing section: oversized wordmark, hairlines. */
function Footer() {
  return (
    <footer className="gutter-x relative border-t border-hairline-soft pt-16 pb-8">
      <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <p className="text-2xl font-extrabold tracking-[-0.02em]">
            NEXUS AI<span className="text-lime">.</span>
          </p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-grey">
            An AI career platform for Indian college students. Resumes, roadmaps, interviews and
            honest college data.
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="meta mb-4">{col.title}</p>
            <ul className="space-y-1">
              {col.links.map((label) => (
                <li key={label}>
                  <Link
                    href={
                      label === "Sign in"
                        ? "/login"
                        : label === "Start free"
                          ? "/register"
                          : "/#platform"
                    }
                    className="inline-flex min-h-11 items-center text-[15px] text-body transition-colors hover:text-ink"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <p className="meta mb-4">Foundation build</p>
          <p className="text-sm leading-relaxed text-grey">
            Phase 05 landing implementation. No live data, statistics, testimonials or college
            facts are shown in this build.
          </p>
          <Badge variant="sample" className="mt-4">
            Sample interface
          </Badge>
        </div>
      </div>
      <p
        aria-hidden
        className="mt-16 text-[clamp(52px,12.5vw,190px)] leading-[0.85] font-extrabold tracking-[-0.035em] text-white/[0.07] uppercase select-none"
      >
        Nexus AI<span className="text-lime/20">.</span>
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hairline-soft pt-6">
        <p className="meta">© 2026 Nexus AI · Foundation</p>
        <p className="meta">India — Campus to career</p>
        <p className="meta">No noise. Just direction.</p>
      </div>
    </footer>
  );
}

export { Footer };
