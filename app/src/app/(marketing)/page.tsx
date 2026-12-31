import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MarketingNav } from "@/components/layout/marketing-nav";
import { Footer } from "@/components/layout/footer";
import { Section, Accent } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { HeroVisual } from "@/components/marketing/hero-visual";
import {
  CollegeShowcase,
  CommunityShowcase,
  InterviewShowcase,
  MentorShowcase,
  ResumeShowcase,
} from "@/components/marketing/showcases";
import { ExpandingAccordion, type Feature } from "@/components/marketing/expanding-accordion";
import { Marquee } from "@/components/marketing/marquee";
import { Faq } from "@/components/marketing/faq";
import { site } from "@/lib/site";

/**
 * Landing — faithful implementation of the approved Concept H prototype
 * (design/prototype.html). Copy is the prototype's own. No statistics,
 * testimonials or college facts. Hero uses generated standalone assets
 * (sepia campus photograph + chrome knot render) matching Concept H.
 */
const strip = [
  {
    index: "01",
    title: "AI Resume Studio",
    text: "Tailored resumes and profiles that speak to real roles.",
  },
  {
    index: "02",
    title: "Smart Skill Path",
    text: "A focused roadmap from where you are to where you need to be.",
  },
  {
    index: "03",
    title: "Mock Interviews",
    text: "Practice with AI, review feedback and walk in prepared.",
  },
  {
    index: "04",
    title: "Internship Match",
    text: "Get matched to opportunities that fit your skills and city.",
  },
];

const principles = [
  {
    n: "/01",
    title: "Honest data",
    text: "College facts carry a source and a verification date — or they are marked “Not verified yet”. Nothing is invented to look impressive.",
  },
  {
    n: "/02",
    title: "AI with a label",
    text: "Scores are AI-assessed estimates, guidance is AI-generated, and your daily usage is metered in the open. You always know what the machine did.",
  },
  {
    n: "/03",
    title: "Built for Bharat",
    text: "B.Tech, diploma, BCA, B.Sc — semester-wise plans, INR, IST, and placement-season timing that matches Indian campuses.",
  },
];

const features: Feature[] = [
  {
    index: "01",
    letter: "R",
    title: "AI Resume Studio",
    description:
      "Upload your resume and get an AI-assessed readiness score, skill-gap analysis against the roles you want, and concrete rewrite suggestions — section by section, not generic advice.",
    chips: ["ATS readiness", "Skill gaps", "Rewrite help"],
  },
  {
    index: "02",
    letter: "S",
    title: "Smart Skill Path",
    description:
      "Tell NEXUS your branch, year and target role. It builds a semester-wise roadmap — what to learn, in what order, at a pace that fits your timetable.",
    chips: ["Semester-wise", "Weekly pace", "Progress tracking"],
  },
  {
    index: "03",
    letter: "M",
    title: "Mock Interviews",
    description:
      "Technical, HR and coding-approach practice with structured AI feedback on clarity, structure and confidence. Coding rounds review your approach — no code execution, stated upfront.",
    chips: ["Technical", "HR rounds", "AI feedback"],
  },
  {
    index: "04",
    letter: "C",
    title: "College Research",
    description:
      "Compare colleges on fees, courses and outcomes with source-attributed, dated facts. If a number is not verified, the card says so — plainly.",
    chips: ["Compare", "Sourced facts", "Eligibility check"],
  },
];

const steps = [
  {
    n: "01",
    title: "Tell us where you stand",
    text: "Degree, branch, college, graduation year, skills and goals — a two-minute onboarding that shapes everything after it.",
  },
  {
    n: "02",
    title: "Get your roadmap",
    text: "The AI mentor turns your profile into a semester-wise skill path with a weekly pace you can actually keep.",
  },
  {
    n: "03",
    title: "Practice like it counts",
    text: "Mock interviews and resume reviews with labelled AI feedback, tracked against your roadmap milestones.",
  },
  {
    n: "04",
    title: "Walk in prepared",
    text: "College and internship decisions backed by sourced data — and a record of progress you can show, not just claim.",
  },
];

export default function LandingPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: site.name,
        url: site.url,
        description: site.description,
        inLanguage: "en-IN",
      },
      {
        "@type": "Organization",
        name: site.name,
        url: site.url,
        logo: `${site.url}/icons/icon-512.png`,
      },
      {
        "@type": "SoftwareApplication",
        name: site.name,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web, Android",
        url: site.url,
        description: site.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      },
    ],
  };
  return (
    <div className="frame">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {/* hairline-grid registration marks */}
      <span aria-hidden className="absolute top-28 left-5 z-[3] font-mono text-sm text-grey-2">
        +
      </span>
      <span aria-hidden className="absolute top-28 right-5 z-[3] font-mono text-sm text-grey-2">
        +
      </span>
      <span aria-hidden className="absolute top-[62%] left-5 z-[3] font-mono text-sm text-grey-2">
        +
      </span>

      <main id="main">
        {/* ---------- HERO ---------- */}
        <div className="gutter-x relative flex min-h-[calc(100svh-24px)] flex-col overflow-hidden">
          {/* warm sepia duotone campus photograph, motion-blurred, right half */}
          <Image
            src="/hero-campus-dusk.webp"
            alt="Indian college campus at dusk"
            fill
            priority
            sizes="100vw"
            className="pointer-events-none object-cover object-[68%_center] [filter:brightness(1.22)_saturate(1.08)]"
          />
          {/* scrims: headline contrast left, cards contrast bottom */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(92deg,#0a0a0a 28%,rgba(10,10,10,.66) 50%,rgba(10,10,10,.08) 76%,rgba(10,10,10,.26)),linear-gradient(0deg,rgba(10,10,10,.88),transparent 30%),linear-gradient(180deg,rgba(10,10,10,.5),transparent 20%)",
            }}
          />
          {/* hairline grid columns */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg,rgba(255,255,255,.055) 1px,transparent 1px) 0 0/25% 100%",
            }}
          />
          <MarketingNav />

          <div className="relative z-[4] mt-2 flex items-center justify-between">
            <p className="meta text-grey">Nexus—AI / 2026</p>
            <p className="meta hidden text-grey sm:block">+&nbsp;&nbsp;India — Campus to Career</p>
          </div>

          <HeroVisual />
          <p
            aria-hidden
            className="meta absolute top-[38%] right-3 z-[4] hidden text-grey [writing-mode:vertical-rl] lg:block"
            style={{ letterSpacing: "0.34em" }}
          >
            Bengaluru — Delhi — Pune — Hyderabad
          </p>

          <div className="relative z-[4] flex flex-1 flex-col justify-center py-[2.2vh]">
            <div className="mb-5 flex items-center gap-3.5" data-reveal>
              <p className="eyebrow text-body">
                <span className="text-lime" aria-hidden>
                  ●
                </span>{" "}
                AI career platform — for Indian college students
              </p>
              <span aria-hidden className="hidden h-px w-[min(180px,20vw)] bg-hairline sm:block" />
            </div>
            <h1 className="text-hero" data-reveal>
              Your Education.
              <span className="block">Your Skills.</span>
              <span className="block">
                Your{" "}
                <span className="serif-accent text-[1.08em] leading-[0.92]">
                  Future
                  <span
                    aria-hidden
                    className="ml-[0.03em] inline-block size-[0.1em] rounded-full bg-lime"
                  />
                </span>
              </span>
            </h1>
            <p
              className="mt-7 max-w-[470px] text-[17px] leading-[1.55] text-body"
              data-reveal
              data-delay="80"
            >
              A calm, AI-led path from classroom to first offer — mentor, roadmap, colleges,
              interviews and resume intelligence, built for students at Indian colleges.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4" data-reveal data-delay="160">
              <Button asChild size="lg">
                <Link href="/register">Get Started</Link>
              </Button>
              <Button asChild size="lg" variant="ghost" arrow={false} className="px-8">
                <Link href="#features">Explore Features</Link>
              </Button>
              <p className="hidden border-l border-hairline pl-5 text-sm leading-normal text-grey xl:block">
                No noise.
                <br />
                Just direction.
              </p>
            </div>
          </div>

          <div className="relative z-[4] flex items-end justify-between gap-4 pb-4">
            <p className="meta text-grey">Est. for batch of 2026</p>
            <p className="meta text-grey">Scroll to explore ↓</p>
          </div>

          <div className="relative z-[4] grid overflow-hidden rounded-[18px] border border-hairline bg-black/55 backdrop-blur-md sm:grid-cols-2 xl:grid-cols-4">
            {strip.map((item, i) => (
              <article
                key={item.index}
                className={`group relative px-[clamp(18px,2.2vw,30px)] py-5 pb-6 transition-colors duration-[260ms] hover:bg-white/[0.04] ${i > 0 ? "border-hairline-soft max-xl:border-t xl:border-l" : ""}`}
              >
                <span
                  aria-hidden
                  className="absolute -top-px left-6 h-0.5 w-10 bg-lime opacity-0 transition-opacity duration-[350ms] group-hover:opacity-100"
                />
                <p className="flex items-start justify-between font-mono text-xs text-grey">
                  /{item.index}
                  <span aria-hidden className="text-grey-2">
                    +
                  </span>
                </p>
                <h2 className="mt-3 text-[18px] font-semibold tracking-[-0.01em]">{item.title}</h2>
                <p className="mt-1.5 max-w-[30ch] text-[13.5px] leading-[1.55] text-grey">
                  {item.text}
                </p>
              </article>
            ))}
          </div>

          {/* diagonal lime marquee clipped by the hero frame bottom */}
          <div className="relative z-[4] -mx-[var(--gutter)] mt-4 -mb-3">
            <Marquee clipped />
          </div>
        </div>

        {/* ---------- MANIFESTO ---------- */}
        <section id="about" className="section-y gutter-x relative">
          <p className="eyebrow mb-8" data-reveal>
            <span className="text-lime" aria-hidden>
              ●
            </span>{" "}
            The idea
          </p>
          <p
            className="max-w-[26ch] text-[clamp(26px,3.6vw,46px)] leading-[1.22] font-medium tracking-[-0.02em]"
            data-reveal
          >
            College teaches you subjects.{" "}
            <span className="text-grey-2">
              Nobody teaches you the route from a semester timetable to an offer letter.
            </span>{" "}
            NEXUS AI is that <Accent>route</Accent>
          </p>
          <div className="mt-16 border-t border-hairline">
            {principles.map((p) => (
              <div
                key={p.n}
                data-reveal
                className="grid items-baseline gap-3 border-b border-hairline-soft py-7 sm:grid-cols-[90px_1fr_1.2fr] sm:gap-6"
              >
                <span className="font-mono text-xs text-lime">{p.n}</span>
                <h3 className="text-[22px] font-semibold">{p.title}</h3>
                <p className="text-[15px] leading-relaxed text-grey">{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- FEATURES ---------- */}
        <Section
          id="features"
          eyebrow="What the AI does"
          heading={
            <>
              Four tools. One <Accent>direction</Accent>
            </>
          }
        >
          <div data-reveal>
            <ExpandingAccordion features={features} />
          </div>
        </Section>

        {/* ---------- HOW IT WORKS ---------- */}
        <Section
          id="students"
          eyebrow="How it works"
          heading={
            <>
              From profile to <Accent>offer</Accent>
            </>
          }
        >
          <ol className="border-t border-hairline">
            {steps.map((step) => (
              <li
                key={step.n}
                data-reveal
                className="group grid items-baseline gap-3 border-b border-hairline-soft py-8 sm:grid-cols-[110px_1fr_1.2fr_auto] sm:gap-6"
              >
                <span className="font-mono text-sm text-lime">{step.n}</span>
                <h3 className="text-2xl font-semibold tracking-[-0.01em]">{step.title}</h3>
                <p className="max-w-[52ch] text-[15px] leading-relaxed text-grey">{step.text}</p>
                <ArrowUpRight
                  aria-hidden
                  className="hidden size-6 text-grey transition-all duration-[260ms] group-hover:rotate-45 group-hover:text-lime sm:block"
                />
              </li>
            ))}
          </ol>
        </Section>

        {/* ---------- SHOWCASES ---------- */}
        <MentorShowcase />
        <CollegeShowcase />
        <InterviewShowcase />
        <ResumeShowcase />
        <CommunityShowcase />

        {/* ---------- FAQ ---------- */}
        <Section
          eyebrow="Questions"
          heading={
            <>
              Asked, <Accent>answered</Accent>
            </>
          }
        >
          <div data-reveal>
            <Faq />
          </div>
        </Section>

        {/* ---------- CTA ---------- */}
        <section className="section-y gutter-x relative text-left">
          <p className="eyebrow mb-8" data-reveal>
            <span className="text-lime" aria-hidden>
              ●
            </span>{" "}
            Begin
          </p>
          <p className="meta mb-6 text-grey" data-reveal>
            Student to <span className="serif-accent text-base normal-case">Hired.</span>
          </p>
          <h2 className="text-section max-w-[16ch]" data-reveal>
            Your first offer starts <Accent>here</Accent>
          </h2>
          <div className="mt-12" data-reveal data-delay="80">
            <Button asChild size="lg">
              <Link href="/register">Get Started</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
