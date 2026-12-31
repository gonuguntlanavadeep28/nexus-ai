import { ArrowUpRight, BadgeCheck, FileText, MessagesSquare, Search, Users } from "lucide-react";
import { Section, Accent } from "@/components/layout/section";
import { Badge } from "@/components/ui/badge";

/**
 * Phase 05 showcase sections. All previews are honestly labelled
 * sample/unverified — no fabricated colleges, members, stats or scores
 * presented as real. Concept H formula: eyebrow /0X → huge heading with
 * one serif italic accent → hairline cards.
 */

function SampleTag({ children }: { children: React.ReactNode }) {
  return <Badge variant="sample">{children}</Badge>;
}

export function MentorShowcase() {
  return (
    <Section
      id="mentor"
      eyebrow="/05 — AI mentor"
      heading={
        <>
          A mentor that knows your <Accent>semester</Accent>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]" data-reveal>
        <div className="rounded-lg border border-hairline bg-card p-[clamp(20px,3vw,36px)]">
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="meta text-grey">Mentor preview</p>
            <SampleTag>Sample conversation</SampleTag>
          </div>
          <div className="space-y-4 text-[15px] leading-relaxed">
            <p className="ml-auto max-w-[82%] rounded-[18px] rounded-br-sm bg-white/[0.07] px-5 py-3.5 text-body">
              I&apos;m in 3rd year CSE and placements feel close. Where do I start?
            </p>
            <p className="max-w-[88%] rounded-[18px] rounded-bl-sm border border-hairline-soft px-5 py-3.5 text-body">
              <span className="mb-1 block font-mono text-[11px] tracking-[0.14em] text-lime uppercase">
                AI-generated guidance
              </span>
              Start with DSA consistency and one strong project. Your roadmap sequences both
              around your timetable — 6 focused hours a week is enough to begin.
            </p>
          </div>
          <p className="meta mt-6 text-grey-2">Demo mode · Daily AI quota shown in app</p>
        </div>
        <div className="flex flex-col justify-between gap-8 rounded-lg border border-hairline p-[clamp(20px,3vw,36px)]">
          <MessagesSquare aria-hidden className="size-8 text-lime" />
          <div>
            <h3 className="text-2xl font-semibold tracking-[-0.01em]">
              Guidance shaped by your profile
            </h3>
            <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-grey">
              Degree, branch, year, skills and target role shape every answer. Scores are
              AI-assessed estimates, usage is metered openly, and demo responses are labelled —
              never passed off as real AI output.
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}

const collegeRows = [
  { field: "Annual fees", value: "Not verified yet" },
  { field: "Courses offered", value: "Not verified yet" },
  { field: "Placement record", value: "Not verified yet" },
  { field: "Rankings", value: "Not verified yet" },
];

export function CollegeShowcase() {
  return (
    <Section
      id="colleges"
      eyebrow="/06 — College research"
      heading={
        <>
          Facts with a <Accent>source</Accent>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]" data-reveal>
        <div className="flex flex-col justify-between gap-8 rounded-lg border border-hairline p-[clamp(20px,3vw,36px)]">
          <Search aria-hidden className="size-8 text-lime" />
          <div>
            <h3 className="text-2xl font-semibold tracking-[-0.01em]">
              Compare colleges, honestly
            </h3>
            <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-grey">
              Fees, courses and outcomes will carry a source and verification date for every
              record. Until a fact is verified, the card says so — we would rather show a gap
              than invent a number.
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-hairline bg-card p-[clamp(20px,3vw,36px)]">
          <div className="mb-2 flex items-center justify-between gap-4">
            <p className="meta text-grey">College card preview</p>
            <Badge variant="unverified">Unverified</Badge>
          </div>
          <h3 className="text-xl font-semibold">College record — coming with sourced data</h3>
          <dl className="mt-6 border-t border-hairline">
            {collegeRows.map((row) => (
              <div
                key={row.field}
                className="flex items-baseline justify-between gap-6 border-b border-hairline-soft py-4"
              >
                <dt className="text-sm text-grey">{row.field}</dt>
                <dd className="font-mono text-[13px] text-unverified">{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="meta mt-5 text-grey-2">Source + verification date shown per fact</p>
        </div>
      </div>
    </Section>
  );
}

export function InterviewShowcase() {
  const rounds = [
    { n: "01", title: "Technical rounds", text: "Concepts, projects and problem-solving, reviewed for clarity and structure." },
    { n: "02", title: "HR rounds", text: "Introduction, strengths and situational answers with honest AI feedback." },
    { n: "03", title: "Coding approach", text: "Explain your approach and code; AI reviews reasoning. No code execution — stated upfront." },
  ];
  return (
    <Section
      id="interviews"
      eyebrow="/07 — Interview preparation"
      heading={
        <>
          Practice like it <Accent>counts</Accent>
        </>
      }
    >
      <div className="grid gap-px overflow-hidden rounded-lg border border-hairline bg-hairline-soft md:grid-cols-3" data-reveal>
        {rounds.map((round) => (
          <article key={round.n} className="group bg-card p-[clamp(20px,3vw,32px)] transition-colors duration-[260ms] hover:bg-card-2">
            <p className="flex items-start justify-between font-mono text-xs text-grey">
              /{round.n}
              <ArrowUpRight aria-hidden className="size-5 text-grey transition-all duration-[260ms] group-hover:rotate-45 group-hover:text-lime" />
            </p>
            <h3 className="mt-10 text-xl font-semibold">{round.title}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-grey">{round.text}</p>
          </article>
        ))}
      </div>
      <p className="meta mt-5 text-grey-2" data-reveal>
        AI-assessed feedback · Estimates, not guarantees
      </p>
    </Section>
  );
}

export function ResumeShowcase() {
  const checks = [
    "ATS readiness — AI-assessed estimate",
    "Skill gaps against your target role",
    "Section-by-section rewrite suggestions",
  ];
  return (
    <Section
      id="resume"
      eyebrow="/08 — Resume intelligence"
      heading={
        <>
          A resume that speaks <Accent>roles</Accent>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]" data-reveal>
        <div className="rounded-lg border border-hairline bg-card p-[clamp(20px,3vw,36px)]">
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="meta flex items-center gap-2 text-grey">
              <FileText aria-hidden className="size-4" /> Analysis preview
            </p>
            <SampleTag>Sample analysis</SampleTag>
          </div>
          <ul className="border-t border-hairline">
            {checks.map((check) => (
              <li key={check} className="flex items-center gap-3 border-b border-hairline-soft py-4 text-[15px] text-body">
                <BadgeCheck aria-hidden className="size-5 shrink-0 text-lime" />
                {check}
              </li>
            ))}
          </ul>
          <p className="meta mt-5 text-grey-2">Private upload · PDF · You control deletion</p>
        </div>
        <div className="flex flex-col justify-between gap-8 rounded-lg border border-hairline p-[clamp(20px,3vw,36px)]">
          <p className="font-mono text-xs text-lime">/08</p>
          <div>
            <h3 className="text-2xl font-semibold tracking-[-0.01em]">Concrete fixes, not generic advice</h3>
            <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-grey">
              Upload your resume and get a labelled AI assessment: what recruiters see first,
              which skills are missing for the roles you want, and exactly which lines to rewrite.
            </p>
          </div>
        </div>
      </div>
    </Section>
  );
}

export function CommunityShowcase() {
  const features = [
    { title: "Interview experiences", text: "Students share real rounds, questions and outcomes — moderated, never fabricated." },
    { title: "Study circles", text: "Branch-wise groups for DSA, core subjects and placement-season preparation." },
    { title: "Senior guidance", text: "Learn from students a semester ahead of you, on the same route." },
  ];
  return (
    <Section
      id="community"
      eyebrow="/09 — Student community"
      heading={
        <>
          Nobody climbs <Accent>alone</Accent>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-3" data-reveal>
        {features.map((feature, i) => (
          <article key={feature.title} className="rounded-lg border border-hairline p-[clamp(20px,3vw,32px)] transition-colors duration-[260ms] hover:bg-white/[0.03]">
            <Users aria-hidden className="size-6 text-lime" />
            <p className="mt-8 font-mono text-xs text-grey">/0{i + 1}</p>
            <h3 className="mt-2 text-xl font-semibold">{feature.title}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-grey">{feature.text}</p>
          </article>
        ))}
      </div>
      <p className="meta mt-5 text-grey-2" data-reveal>
        Community opens with accounts · No fake members or testimonials
      </p>
    </Section>
  );
}
