import Link from "next/link";
import { Badge } from "@/components/ui/badge";

const columns = [
  {
    title: "Platform",
    links: [
      { label: "College Research", href: "/colleges" },
      { label: "AI Mentor", href: "/register" },
      { label: "Resume Analyser", href: "/register" },
      { label: "Interview Preparation", href: "/register" },
      { label: "Career Roadmap", href: "/register" },
    ],
  },
  {
    title: "Students",
    links: [
      { label: "How it works", href: "/#platform" },
      { label: "Questions", href: "/#faq" },
      { label: "Sign in", href: "/login" },
      { label: "Start free", href: "/register" },
    ],
  },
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
              {col.links.map(({ label, href }) => (
                <li key={label}>
                  <Link
href={href}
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
          <p className="meta mb-4">Honest by design</p>
          <p className="text-sm leading-relaxed text-grey">
            College facts carry a source and verification date, or are marked not verified.
            AI scores are labelled estimates. Nothing is invented.
          </p>
          <Badge variant="sample" className="mt-4">
            Free for students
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
        <p className="meta">© 2027 Nexus AI</p>
        <p className="meta">India — Campus to career</p>
        <p className="meta">No noise. Just direction.</p>
      </div>
    </footer>
  );
}

export { Footer };
