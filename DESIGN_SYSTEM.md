# NEXUS AI — Design System (Phase 04)

**Version:** 2.0 · **Date:** 2026-12-31 · **Status:** Concept H **approved by user** ("rebuild prototype at this level"). Prototype rebuilt; **no app modules implemented** — implementation waits for the user's next stage prompt.
**Identity:** *Student to Hired — restraint + scale.* Near-black canvas, one grotesque typeface at extreme scale against tiny mono meta text, 1px hairlines instead of shadows, colour carried by imagery, and a single electric-lime accent used as punctuation. Calm, expensive, confident — with student energy kept in the chrome 3D form and the lime marquee, not in decoration everywhere.

## How we got here (decision record)

1. **v1 "Cinematic precision"** (graphite/deep-navy/ice-blue/champagne glass, constellation hero) — **rejected by the user** 2026-12-31: "didn't like that style". Do not revive navy glassmorphism.
2. Concepts A–G explored from the installed repos (Solar Editorial, Swiss Signal, Chrome Playground, Lime Arcade OS, Clay Campus, Emerald Trophy Room, Iridescent Bubble Lab). User liked **C Chrome Playground** (charcoal + electric lime + chrome 3D).
3. User pointed to the Framer template **Norvin** (framer.com/marketplace/templates/norvin, live at norvin.framer.website) as the required **experience level**. We borrow its *principles* — oversized type, hairline grid with "+" marks, pill CTA with inset arrow chip, expanding accordion cards, diagonal marquee, calm staggered reveals, restraint + scale — **never its copy, assets, or layout verbatim**.
4. **Concept H** applied that level to the liked lime/chrome direction and was **approved**. This document + `design/prototype.html` + `design/tokens.css` are the Concept H system.

Concept images live in `design/concepts/` (A–H). Stats/company names invented by the image generator in early concepts must never ship.

## Two modes, one system

| | Landing (Persuade) | App views (Operate) |
|---|---|---|
| Job | Make a student feel the route is real | Help a student finish tasks fast |
| Type | Display scale, viewport-width headings | Section/card scale, plain labels |
| Density | Generous negative space, edge-anchored meta | Denser grids, persistent slim nav |
| Text contrast | Grey meta allowed for atmosphere | Body ≥ `--body` (#c9c9c4) on card; grey only for labels |
| Motion | Reveals, marquee, expanding panels, chrome float | Micro-feedback only: quota, progress, AI states |
| Navigation | Minimal links + one CTA | Always visible, current page marked |

Dashboard, AI mentor, college research, interview hub, resume analyser and mobile dashboard are Operate mode. Same tokens, same radius system, same lime — clearer and denser. Norvin's hidden nav and tiny low-contrast body text are showcase choices we deliberately do **not** copy into the product.

## Colour

Near-monochrome UI; colour comes from imagery (warm duotone campus photography) and one accent.

- `--bg #0a0a0a` canvas · `--bg-frame #0e0e0e` inset hero frame · `--card #141414` / `--card-2 #181818` charcoal cards, separated by 1px hairlines, not shadows.
- `--ink #f5f5f2` headings + primary CTA fill · `--body #c9c9c4` body · `--grey #9a9a94` secondary/meta · `--grey-2 #6f6f6a` faintest meta (decorative/large only).
- `--lime #c8f31d` — **the single accent**: full stop after *Hired*, active states, progress/quota bars, marquee band, focus ring, sample-data chips. If lime is everywhere, it means nothing; budget it.
- `--unverified #e8c476` reserved for "Not verified yet" states. Danger `#ff7a7a` for errors only.
- No purple, no rainbow feature cards, no gradients as decoration (gradients only inside imagery/chrome material).

## Typography

One grotesque sans (**Archivo**), one italic serif accent (**Instrument Serif** italic), mono for meta (**JetBrains Mono**). Hierarchy by scale and weight, not by adding typefaces.

**Strict 4-step scale — refuse intermediate sizes:**

1. **Display** `clamp(58px, 11.2vw, 176px)`, weight 800, line-height .88, tracking −.035em, uppercase. Hero only: `STUDENT TO` / *Hired* + lime full stop.
2. **Section** `clamp(40px, 6.4vw, 92px)`, weight 800, lh .96, tracking −.03em, uppercase.
3. **Card** 19–28px semibold for card/panel titles; body 15–17px, lh 1.55–1.65.
4. **Meta** 11px mono uppercase, letter-spacing .14–.18em, grey. Eyebrows (`● WHAT THE AI DOES`), indices (`/01`–`/04`), corner labels.

Rules: **one italic serif accent word per headline maximum** (*Hired.*, *direction.*, *offer.*, *answered.*). Numbers are design elements (01–04 steps, /01 indices, oversized footer wordmark). Indian digit grouping for INR; tabular numerals for fees/scores.

## Geometry & layout

- **Inset rounded hero frame**: 12px margin, 28px radius, 1px hairline — the frame is a recurring brand device (landing sections and footer live inside frames).
- **Hairline grid**: faint vertical rules at 25% intervals with small "+" registration marks. Blueprint undertone, never noisy.
- **One radius system**: frame 28 / panels 24 / cards 18 / inner 12 / **pill for every CTA, chip, nav and input**.
- **CTA anatomy**: white pill + black inset circular arrow chip (rotates 45° on hover) + duplicated-label text rollover. Secondary: dark pill, hairline border.
- **Card anatomy is standardised**: eyebrow/index → title → one-line description → chips/actions. Same anatomy for features, colleges, modes, recommendations.
- Edge-anchored hero meta: logo top-left with mono subline, links centre, sign-in + CTA top-right, batch/cities/scroll cues in corners.
- Section formula repeats: eyebrow → huge heading (one italic accent) → bordered cards/rows with hairline dividers. Alternate dense grids with one big statement moment (manifesto).

## Signature interactions (prototype → real build mapping)

| Interaction | Prototype (vanilla) | Real build |
|---|---|---|
| Fade-up staggered scroll reveals (800ms, 60–100ms stagger) | IntersectionObserver + CSS | **GSAP ScrollTrigger** |
| Expanding accordion feature cards (/01–/04, hover/click/focus, stacked on mobile) | Flex-grow transition 650ms | **GSAP** or Motion layout animation |
| Diagonal lime marquee (one maximum, carries real words: Resume — Skills — Interviews…) | CSS keyframes 26s | GSAP / CSS; pause on reduced-motion |
| CTA label rollover + arrow-chip rotate, 200–350ms hovers | CSS transitions | **Motion** springs, Emil timing rules |
| Chrome torus hero object, slow float, pointer parallax | SVG gradient stand-in, labelled | **Three.js / R3F** (Claude Design skills), lazy-loaded, static fallback on mobile/low-power |
| Duotone campus imagery merging behind type | CSS warm radial gradients, labelled stand-in | One photographic treatment: same crop, same warm grade, motion-blur |
| Page/view transitions 300–500ms dark fade | CSS view fade | Motion / Next.js transitions |
| App feedback: quota countdown, progress rings/bars, AI generating states | CSS transitions + demo JS | Motion; spend motion budget here, not on decoration |

Motion rules (Emil Kowalski): nothing animates without a reason; hovers 200–350ms; native cursor always (no custom cursor); no scroll-jacking or pinning in task flows; `prefers-reduced-motion` disables marquee, float, reveals and smooth scroll.

## Honesty rules in the UI (from PRD, non-negotiable)

- Sample/demo data is labelled **Sample** (lime chip) wherever it appears in prototypes and demo mode.
- College facts carry **source + last-verified date**, or read **"Not verified yet"** in the unverified colour. Placeholder college names in the prototype; no invented fees, rankings, placements, testimonials, statistics or company logos anywhere.
- AI scores are labelled **AI-assessed estimate**; mentor output is labelled **AI-generated**; coding practice states **AI review only — no code execution**.
- AI quota is visible before the limit: messages left today, reset at midnight IST, metered per user.

## Accessibility

- WCAG 2.2 AA target. Body text `--body` on `--card`/`--bg`; `--grey-2` never carries body copy. Lime on near-black passes for large text/UI accents; black text on lime for filled states.
- Visible focus: 2px lime outline, 3px offset, on every interactive element. Expanding panels and FAQ are keyboard-operable (`aria-selected` / `aria-expanded`, Enter/Space).
- Touch targets ≥ 44px (switcher, nav, chips, phone nav, FAQ rows).
- Reduced motion respected end-to-end. Decorative chrome/marquee/`+` marks are `aria-hidden`. Rings and charts carry text equivalents (score + label), never colour alone.
- Mobile: expanding panels stack, hero strip collapses, app grids go single-column, phone view is thumb-first with bottom navigation and next-step-first hierarchy.

## Deliverables (Phase 04 v2)

- `design/prototype.html` — single self-contained file, 7 switchable views (floating pill switcher + `#hash` routing): **Landing** (hero frame, manifesto + principles, expanding /01–/04 features, numbered how-it-works, diagonal lime marquee, FAQ accordion, CTA, oversized footer), **Student dashboard**, **AI mentor** (demo chat + quota countdown), **College research** (search/filter, unverified states, compare tray), **Interview hub**, **Resume analyser** (sample analysis run), **Mobile dashboard** (phone frame).
- `design/tokens.css` — Concept H tokens; maps to the Tailwind theme at implementation.
- `design/concepts/` — concept images A–H for reference.

## Resources applied

Taste Skill (art direction, anti-generic rules, plain copy) · Impeccable (Persuade/Operate modes, critique gate) · UI/UX Pro Max (tokens, accessibility, UX rules) · Claude Design (Three.js/R3F chrome hero plan) · GSAP skills (scroll storytelling) · Motion (component springs/rollovers) · Emil Kowalski (timing/restraint) · 21st Magic (component sourcing at implementation, after user sign-in). Norvin used as an experience-level reference only.

## Next step

Visual direction approved. Implementation (scaffold, modules) starts only on the user's next stage prompt — stage-gate workflow. First build slice should prove the landing hero (R3F chrome + duotone imagery + GSAP reveals) against this prototype before app modules.
