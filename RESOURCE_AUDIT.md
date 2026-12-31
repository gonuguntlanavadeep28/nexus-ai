# NEXUS AI — Phase 01: Workspace and Resource Audit

**Date:** 2026-12-31
**Status:** Audit only. No application code written. No resource pack downloaded, deleted, overwritten, or modified.
**Product:** NEXUS AI — premium AI-powered student career and education platform.
**Hub inspected:** `~/workspace/tools/app-web-skills/` (registry: `REGISTRY.md` there)
**Muse wrappers inspected:** `~/workspace/custom-skills/<pack>/SKILL.md` for all 12 packs, cross-checked against the hub registry and install records in memory.
**Existing NEXUS AI code:** None found in `~/workspace/` — this is a greenfield project. The two existing spaces (`devil-business-website`, `devil-immersive-3d-website`) are unrelated devil-themed demos and are **not** a base for NEXUS AI.

> Critical distinction: these 12 packs are mostly **agent skills** (instructions, design data, patterns, and MCP access for the builder), not runtime libraries to bundle into NEXUS AI. Only a few imply runtime npm packages (Motion, GSAP, Three.js/R3F, Convex, shadcn/ui + Tailwind, Sonner). The audit separates "skill guidance" from "runtime dependency" for every pack.

---

## Summary table

| # | Pack | Actual location | Type | Verdict for NEXUS AI |
|---|---|---|---|---|
| 1 | UI/UX Pro Max | `tools/app-web-skills/ui-ux-pro-max-skill/` | Skill + local design database | **Core** — design system source |
| 2 | Taste Skill | `tools/app-web-skills/taste-skill/` | Skill (art direction + copy) | **Core** — anti-generic-AI look |
| 3 | Impeccable | `tools/app-web-skills/impeccable/` + `custom-skills/impeccable/` | Skill (critique/audit/polish) | **Core** — quality gate |
| 4 | Anthropic Skills | `tools/app-web-skills/anthropics-skills/` | 19 skills | **Selective** — frontend-design, webapp-testing, claude-api only |
| 5 | 21st Magic MCP | `tools/app-web-skills/magic-mcp/` | MCP + 4 skills | **Useful, auth-gated** — component sourcing |
| 6 | Motion | `tools/app-web-skills/motion/` (starter, `motion@15.0.4`) | Runtime library + AI kit | **Core runtime** — UI animation |
| 7 | GSAP Skills | `tools/app-web-skills/gsap-skills/` + `gsap/` starter (`gsap@3.15.1`) | Skills + runtime library | **Core runtime** — scroll/timeline |
| 8 | Emil Kowalski Skills | `tools/app-web-skills/emilkowalski-skills/` | 17 skills | **Core** — animation taste/polish |
| 9 | Claude Design Skills | `tools/app-web-skills/claudedesignskills/` | 21 skills (3D/WebGL) | **Selective** — Three.js/R3F layer only |
| 10 | Claude Motion Skills | `tools/app-web-skills/claude-motion-skills/` + `iart-motion/` | 16 packs / 54 skills | **Mostly do not use** — video-oriented |
| 11 | Vercel Agent Skills | `tools/app-web-skills/vercel-agent-skills/` | 9 skills | **Core** — React/Next quality + deploy (on request) |
| 12 | Convex Agent Skills | `tools/app-web-skills/convex-agent-skills/` | 31 skills | **Proposed backend** — needs your approval |

Extra item in the hub, not in your list of 12: `pixelfx/` (244 pixel-art effects). Out of scope for NEXUS AI unless you later want gamified pixel VFX. Not used.

---

## 1. UI/UX Pro Max
- **Location:** `~/workspace/tools/app-web-skills/ui-ux-pro-max-skill/` — nextlevelbuilder/ui-ux-pro-max-skill v2.15.0, MIT, commit `c5bf3c9`. Wrapper: `custom-skills/ui_ux_pro_max/`. Seven sub-skills symlinked into `~/.claude/skills/` + `~/.agents/skills/`.
- **Verified capabilities:** searchable local design intelligence, no network, Python 3 stdlib only (verified 2026-12-31 on Python 3.12.3): 80 UI styles (51 active), 194 product palettes/reasoning profiles, 74 font pairings, 141 UX guidelines, 105 icons, 20 GSAP motion presets, 25 chart types, guidelines for 23 stacks **including Next.js, React, shadcn, and Three.js**. Sub-skills: `ui-styling` (shadcn/ui on Radix + Tailwind), `design-system` (primitive→semantic→component tokens, CSS variables), `brand`, `design`, `banner-design`, `slides`. Design-system generation with variance/motion/density dials and token export (DTCG/CSS).
- **NEXUS AI use:** First step of design. Generate the NEXUS design system (pattern, palette, typography, effects, anti-patterns), persist `design-system/nexus-ai/MASTER.md`, export tokens to CSS variables, use chart guidance for student progress/career analytics, and run its pre-delivery checklist (4.5:1 contrast, focus/keyboard, 44px targets, reduced motion, no horizontal scroll).
- **Dependencies:** Python 3 for search only. Runtime implication: Tailwind + shadcn/ui (Radix) if we follow `ui-styling` — proposed, see TECH_STACK.md.
- **Compatibility/conflicts:** Stack-agnostic guidance; fully compatible with Next.js/React/TypeScript. Overlaps Taste/Impeccable/frontend-design on design decisions — resolved by hierarchy in TECH_STACK.md. Its `design` sub-skill mentions external AI image APIs (Gemini etc.) — **opt-in only, will not be used**.
- **Installation:** Already installed. Nothing to install for the skill; project runtime packages are installed into NEXUS AI's own `package.json` in Phase 02, after approval.

## 2. Taste Skill
- **Location:** `~/workspace/tools/app-web-skills/taste-skill/` — Leonxlnx/taste-skill v2.6.0, MIT, commit `033b4aa`. Skills: `design-taste-frontend`, `taste-copywriting`.
- **Verified capabilities:** Art-direction draws via Node scripts (`style.mjs`, `look.mjs`; needs Node 22+, this machine has Node 24), anti-generic-AI rules (no preset purple/neon, card trios, glow, eyebrow labels), plain-language interface copy, local browser look-check.
- **NEXUS AI use:** Leads art direction for landing/marketing surfaces and dashboard personality; copywriting for student-facing plain language. Important because "premium AI platform" defaults to exactly the purple-glow look this skill forbids — NEXUS needs a distinctive identity (to be chosen with you in Phase 02).
- **Dependencies:** Node 22+ for its scripts (build-time only). No runtime dependency.
- **Compatibility/conflicts:** Framework-agnostic. Its "≥8 sections" rule applies to marketing pages, not the app dashboard (dashboards start inside the task). Conflicts with UI/UX Pro Max recommendations are resolved in favour of the brief + Taste on look, Pro Max on UX/accessibility data.
- **Installation:** Already installed.

## 3. Impeccable
- **Location:** `~/workspace/tools/app-web-skills/impeccable/` — pbakaus/impeccable v4.13.22, Apache-2.0, commit `98b3a9d`. Muse copy: `custom-skills/impeccable/`.
- **Verified capabilities:** 24 commands (critique, audit, polish, bolder, quieter, harden, animate, typeset, layout, onboard, adapt, optimize, live, …), 63-rule AI-slop detector (`npx impeccable detect`), per-project `PRODUCT.md`/`DESIGN.md` context via `/impeccable init`, modes: Persuade (landing), Operate (dashboard), Read (docs), Experience.
- **Known gap:** Installer bundle download failed twice on 2026-12-31, so it was installed manually from the clone — the automatic design hook is missing. Skill itself is present. Retrying `npx impeccable install -y` is optional and needs your OK (it runs an installer).
- **NEXUS AI use:** Quality gate at every milestone: `init` once at project start, `critique`/`audit` before showing you a surface, `polish`/`harden` before launch, `onboard` for student first-run flows, `detect` in CI-style checks.
- **Dependencies:** Node for CLI/detector (build-time). No runtime dependency.
- **Compatibility/conflicts:** Framework-agnostic. Overlaps Vercel `web-design-guidelines` audit — use Impeccable for design critique, Vercel guidelines for code-level interface rules.
- **Installation:** Already installed (manual). `/impeccable init` runs once inside the NEXUS project in Phase 02.

## 4. Anthropic Skills
- **Location:** `~/workspace/tools/app-web-skills/anthropics-skills/` — anthropics/skills, Apache-2.0, commit `719bc4d`, 19 skills under `skills/<name>/SKILL.md`.
- **Verified capabilities relevant here:** `frontend-design` (distinctive visual design), `webapp-testing` (Playwright: behaviour checks, screenshots, browser logs), `claude-api` (Claude API/SDK reference: streaming, tool use, caching, pricing — TypeScript included), `web-artifacts-builder` (React/Tailwind/shadcn artifacts), `theme-factory`, `mcp-builder`.
- **NEXUS AI use:** `frontend-design` as supporting design voice; `webapp-testing` for Playwright QA of the real app; `claude-api` **only if** you choose Claude as (one of) the AI provider(s) for career guidance/chat — that is a product/cost decision for you, not assumed.
- **Do not use for NEXUS:** `brand-guidelines` (Anthropic's own branding), `slack-gif-creator`, `academy-guide`, `discernment-nudge` (never auto-apply per your preference), document skills (docx/pdf/pptx/xlsx — Muse built-ins lead; possibly later for resume export, revisit then), `canvas-design`/`algorithmic-art` (marketing assets only if asked).
- **Dependencies:** Playwright for webapp-testing (dev dependency, Phase 02+). No runtime dependency from the pack itself.
- **Compatibility/conflicts:** Anthropic states these are demonstration/educational skills; Muse built-ins win on overlap. Fully compatible with Next.js/React/TS.
- **Installation:** Already installed.

## 5. 21st Magic MCP
- **Location:** `~/workspace/tools/app-web-skills/magic-mcp/` — 21st-dev/magic-mcp plugin v1.2.5, ISC, commit `94ae77c`. MCP server `21st` → `https://21st.dev/api/mcp` configured in `~/.claude.json`. Skills: `21st`, `21st-registry`, `21st-design-sync`, `21st-video`.
- **Verified capabilities:** Find real React/shadcn components, themes, sections, logos (12k+ claimed by the skill) with code; show options to pick from; publish components/themes (outward action).
- **Auth gate (important):** First MCP use needs your 21st.dev sign-in (OAuth) or a free API key from 21st.dev/mcp. **Not yet verified as authenticated in this host.** Never paste a key in chat; use secure entry. If unavailable, work continues with shadcn/ui directly — this pack is an accelerator, not a blocker.
- **NEXUS AI use:** Source premium hero/dashboard components as starting points, then adapt to the NEXUS design system (never paste blindly; respect component licences/attribution).
- **Do not use:** `21st-video` (product videos only, not this project), publishing to 21st.dev unless you explicitly ask for that exact item.
- **Dependencies:** Network + 21st.dev account. Fetched components typically assume React + Tailwind + shadcn/ui — aligns with the proposed stack.
- **Compatibility/conflicts:** React/shadcn-centric — another reason to standardise on shadcn/ui. Component code quality varies; every import gets reviewed against Pro Max UX rules + Taste.
- **Installation:** Already installed; only your sign-in remains, when/if you want it.

## 6. Motion
- **Location:** Starter `~/workspace/tools/app-web-skills/motion/` with `motion@15.0.4` installed and import-verified (`package.json` read in this audit). Motion AI Kit v14.5.0 installed globally for Claude Code: `/motion` skill, `motion-reviewer` agent, MCP server `motion` → `https://mcp.motion.dev` (hosted, no API key) in `~/.claude.json`.
- **Verified capabilities:** `motion/react` (successor to framer-motion) — springs, gestures, layout animations, exit animations. AI kit serves specialised skills (modal, performance audit, …) via MCP when the host exposes it.
- **NEXUS AI use:** **Core runtime animation** for app UI: page/section entrances, card hover/tap, modals, toasts, onboarding steps, progress indicators. Springs over linear easing; transform/opacity only; `prefers-reduced-motion` respected.
- **Dependencies:** Runtime `motion` in NEXUS `package.json` (React peer). Do **not** add `framer-motion` to a new project.
- **Compatibility/conflicts:** First-class with React/Next.js (client components). Division of labour vs GSAP below — Motion owns component-level interaction, GSAP owns scroll/timeline. MCP availability in Muse host is not guaranteed; fallback is the installed package + current motion.dev docs, stated plainly if so.
- **Installation:** Skill/kit already installed. Phase 02: `npm install motion` inside NEXUS AI.

## 7. GSAP Skills
- **Location:** `~/workspace/tools/app-web-skills/gsap-skills/` — greensock/gsap-skills, MIT, commit `aed9cfd`, 8 skills. Starter `~/workspace/tools/app-web-skills/gsap/` with `gsap@3.15.1` (read in this audit). GSAP is 100% free including all plugins (SplitText, MorphSVG, …), public npm, no Club token.
- **Verified capabilities:** `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger` (pinning/scrub/parallax), `gsap-plugins`, `gsap-utils`, `gsap-react` (`useGSAP`/`gsap.context()` cleanup), `gsap-frameworks`, `gsap-performance`. `gsap.matchMedia()` for responsive + reduced motion.
- **NEXUS AI use:** **Core runtime** for marketing/landing scroll storytelling (hero reveal, career-path journey scroll, pinned feature sections), text effects, SVG path animation (e.g. animated learning roadmap). Not for routine dashboard micro-interactions — that's Motion/Emil territory.
- **Dependencies:** Runtime `gsap` in NEXUS `package.json`. Register plugins explicitly; clean up on unmount.
- **Compatibility/conflicts:** Framework-agnostic; works in Next.js client components. Conflict risk only if GSAP and Motion animate the same property on the same element — rule: one owner per element/property. UI/UX Pro Max also ships 20 GSAP presets — use as inspiration, implement via these official skills.
- **Installation:** Already installed. Phase 02: `npm install gsap` inside NEXUS AI.

## 8. Emil Kowalski Skills
- **Location:** `~/workspace/tools/app-web-skills/emilkowalski-skills/` — emilkowalski/skills, MIT, commit `3ee2f06`, 17 skills (copies in `~/.claude/skills/`).
- **Verified capabilities:** `emil-design-eng` (should it animate, curve, duration, interruption, exit; button `:active` scale, origin-aware transforms, custom easing), `improve-animations`, `choreograph`, `gestures`, `apple-design`, `mobile-native`, `pick-ui-library`, `ui-research`, `prototype`, `break-ui` (worst-case data), `fix-layout-shift` (CLS), `ask-sonner` (Sonner toasts), cheatsheets (`ui-cheatsheet.md`, `performance-cheatsheet.md`).
- **NEXUS AI use:** The "does it feel right" layer over Motion/GSAP: animation restraint (frequent actions don't animate), dashboard polish, mobile-native feel for students on phones, `break-ui` with real worst-case student data (long names, empty states), Sonner for toasts.
- **Do not use:** `write-swift`, `animate-expo` (only if a native app is later approved), `learn-taste` writes `DESIGN.md` only with your consent.
- **Dependencies:** None runtime except implied Sonner (proposed). Guidance only.
- **Compatibility/conflicts:** React/web focused; complements Motion (Emil is a Motion-ecosystem author; Sonner is his). No conflicts.
- **Installation:** Already installed.

## 9. Claude Design Skills
- **Location:** `~/workspace/tools/app-web-skills/claudedesignskills/` — freshtechbro/claudedesignskills, MIT, commit `1da73fe` (2025-11-19 — oldest pack here). Canonical skills in `.claude/skills/` (21); duplicate copies under `.factory/` and `plugins/` are ignored. Its `gsap-scrolltrigger` and `skill-creator` were deliberately skipped — official versions win.
- **Verified capabilities:** 3D/WebGL: `threejs-webgl`, `react-three-fiber`, `babylonjs-engine`, `aframe-webxr`, `playcanvas-engine`, `pixijs-2d`, `lightweight-3d-effects`, `spline-interactive`, `blender-web-pipeline`, `substance-3d-texturing`, `web3d-integration-patterns` (Three.js + GSAP + R3F + Motion). Animation: `animejs`, `lottie-animations`, `rive-interactive`, `react-spring-physics`, `motion-framer` (older — installed Motion wins), `animated-component-libraries` (Magic UI, React Bits), `locomotive-scroll`, `barba-js`, `scroll-reveal-libraries`. Design: `modern-web-design` (2024–25 trends; supporting reference only).
- **NEXUS AI use (selective):** `react-three-fiber` + `threejs-webgl` + `web3d-integration-patterns` for **one** premium 3D moment (e.g. interactive career constellation / skill galaxy on the landing hero), with strict performance budget, DPR caps, and mobile/reduced-motion fallback. `animated-component-libraries` as component inspiration. Lottie/Rive only if a specific asset need appears.
- **Do not use:** Babylon, A-Frame/WebXR, PlayCanvas, PixiJS, Spline, Blender/Substance pipeline (no 3D asset production in scope; heavy), Anime.js / React Spring / Locomotive / Barba / AOS (duplicate Motion+GSAP — adding them creates conflict and bundle bloat), `motion-framer` (superseded), `modern-web-design` as a decision-maker.
- **Dependencies (if 3D approved):** Runtime `three`, `@react-three/fiber`, possibly `@react-three/drei`. Client-only, lazy-loaded, never on dashboard critical path.
- **Compatibility/conflicts:** R3F is React/Next compatible (dynamic import, `ssr: false`). Pack age (Nov 2025) means API details must be checked against current Three.js/R3F docs at build time — do not trust it blindly.
- **Installation:** Already installed. Runtime 3D packages only if you approve the 3D hero.

## 10. Claude Motion Skills (iart.ai)
- **Location:** Index `~/workspace/tools/app-web-skills/claude-motion-skills/` (DigitalRavagers, MIT, `91834c6`) + 16 iart-ai packs in `~/workspace/tools/app-web-skills/iart-motion/`, 54 skills linked.
- **Verified capabilities:** Mostly **video** packs: TikTok, text-message, YouTube, e-commerce, ads, data, explainer, maps, kinetic typography, Manim, Remotion/After Effects, freelance motion. Web-relevant minority: `web-animation-skills` (gsap-web, svg-animation, lottie-animation, micro-interaction, page-transition, 60fps, accessible-animation, glassmorphism), `webgl-animation-skills` (threejs-animation, shader-glsl, particle-system), `data-animation-skills` (chart-animation, animated-infographic).
- **NEXUS AI use:** **Mostly do not use.** At most, supporting reference from web-animation (accessible/60fps animation), shader/particle ideas for the hero, and chart-animation thinking for analytics. Emil + Motion + GSAP lead all UI animation decisions.
- **Do not use:** All video/Remotion/Manim/freelance packs for NEXUS AI (they belong to your video work, with its own rules). Name collision already handled: iart explainer is linked as `iart-explainer-video`.
- **Dependencies:** None for NEXUS. (Video packs would need Remotion/Manim — not installed for this project.)
- **Compatibility/conflicts:** Web-animation guidance overlaps GSAP/Emil; official/current skills win.
- **Installation:** Already installed; nothing added.

## 11. Vercel Agent Skills
- **Location:** `~/workspace/tools/app-web-skills/vercel-agent-skills/` — vercel-labs/agent-skills, commit `18e8440`, 9 skills.
- **Verified capabilities:** `vercel-react-best-practices` (40+ React/Next performance rules; waterfalls + bundle first), `vercel-composition-patterns` (compound components, React 19), `vercel-react-view-transitions`, `vercel-react-native-skills`, `web-design-guidelines` (100+ interface rules audit), `writing-guidelines`, `vercel-optimize`, `deploy-to-vercel`, `vercel-cli-with-tokens`.
- **NEXUS AI use:** **Core engineering quality**: Next.js data-fetching/bundle discipline, component API design for the design system, UI audit pass. Deployment to Vercel is the natural fit for Next.js — but only when you explicitly ask to deploy; never paste tokens in chat (secure entry / your own `vercel login`).
- **Do not use (yet):** `vercel-react-native-skills` (no mobile app in Phase 01 scope), `writing-guidelines` unless you ask for a docs review, `vercel-optimize` until a deployed project exists.
- **Dependencies:** None runtime. Vercel account only at deploy time.
- **Compatibility/conflicts:** Built for Next.js/React — perfect fit. View Transitions complement Motion (Motion wins for gesture/spring work).
- **Installation:** Already installed.

## 12. Convex Agent Skills
- **Location:** `~/workspace/tools/app-web-skills/convex-agent-skills/` — get-convex/agent-skills, Apache-2.0, commit `d06f2e4`, 31 `convex*` skills.
- **Verified capabilities:** Entry/design (`convex`, `convex-expert`, `convex-design`, `convex-agent` for AI agents on Convex, `convex-create-component`), build (`convex-auth`, `convex-authz`, `convex-crons`, `convex-seed`, `convex-test`, `convex-verify`, `convex-reviewer`), ship/operate (`convex-deploy-guard`, `convex-launch-readiness`, `convex-env`, `convex-migrate` + rehearse, `convex-backup`, `convex-billing`, `convex-cost`, `convex-optimize`, `convex-monitor`, `convex-self-heal`, …). Convex itself: all-TypeScript reactive backend — database, server functions, scheduling, file storage, auth, realtime sync, transactional functions.
- **NEXUS AI use (proposed, your decision):** Student profiles, career roadmaps, course/progress data, realtime AI chat state, scheduled reminders (crons), file storage (resumes), auth + role-based authz (student/mentor/admin), AI agent workflows. Type-safe end-to-end with Next.js; realtime suits dashboards and chat.
- **Dependencies:** Runtime `convex` package + a Convex account/deployment (free tier exists; exact current pricing/limits to verify at setup — not assumed here). Auth provider choice (Convex Auth vs Clerk etc.) is a Phase 02 decision.
- **Compatibility/conflicts:** First-class Next.js/React/TypeScript support. Trade-off: vendor lock-in vs building your own API+DB (e.g. Postgres/Prisma) — see TECH_STACK.md alternatives. Production actions (deploy, migrate, backup, billing, env) only on your explicit request; never paste deploy keys in chat.
- **Installation:** Skills already installed. Project setup (`npx convex dev` etc.) only after you approve Convex.

---

## Cross-pack compatibility matrix

| Concern | Next.js | React | TypeScript | Three.js | GSAP | Motion |
|---|---|---|---|---|---|---|
| UI/UX Pro Max | ✅ stack guide | ✅ | ✅ | ✅ stack guide | ✅ 20 presets | guidance only |
| Taste | ✅ agnostic | ✅ | ✅ | — | — | — |
| Impeccable | ✅ agnostic | ✅ | ✅ | — | — | animate command |
| Anthropic | ✅ | ✅ | ✅ claude-api TS | — | — | — |
| 21st MCP | ✅ | ✅ shadcn | ✅ | — | — | components may use it |
| Motion | ✅ client comp. | ✅ `motion/react` | ✅ | — | coexist, split duties | — |
| GSAP | ✅ client comp. | ✅ `useGSAP` | ✅ types included | ✅ scroll-driven 3D | — | coexist, split duties |
| Emil | ✅ | ✅ | ✅ | — | taste layer | taste layer |
| Claude Design | ✅ R3F dynamic | ✅ R3F | ✅ | ✅ core | ✅ integration patterns | ✅ integration patterns |
| Claude Motion | ⚠️ reference | ⚠️ | ⚠️ | ⚠️ shader/particles | ⚠️ gsap-web | — |
| Vercel | ✅ core | ✅ core | ✅ | — | — | view transitions complement |
| Convex | ✅ core | ✅ hooks | ✅ end-to-end | — | — | — |

## Conflicts and how they are resolved
1. **Four design voices** (Pro Max, Taste, Impeccable, frontend-design + modern-web-design): hierarchy — brief/your taste > Taste (look) + Pro Max (UX data/tokens) > Impeccable (critique gate) > frontend-design (support) > modern-web-design (reference only).
2. **Animation library sprawl** (Motion, GSAP, Anime.js, React Spring, Locomotive, Barba, AOS, motion-framer): only **Motion + GSAP** are runtime. Everything else is reference or rejected. One owner per element/property.
3. **Duplicate skills already resolved at install:** official GSAP `gsap-scrolltrigger` and Anthropic `skill-creator` win over Claude Design copies; iart explainer renamed.
4. **shadcn/ui assumption:** Pro Max `ui-styling`, 21st, and web-artifacts-builder all assume Tailwind + shadcn/ui (Radix). Adopting it once satisfies all three; mixing another component library would conflict.
5. **MCP availability:** Motion MCP (no key) and 21st MCP (sign-in needed) are configured for Claude Code in `~/.claude.json`; whether Muse host exposes them must be verified at first use — fallbacks exist for both, neither blocks the build.
6. **Impeccable hook missing** (manual install): detector/commands present; automatic hook absent. Optional retry needs your OK.
7. **Pack freshness:** Claude Design Skills is from Nov 2025; verify Three.js/R3F APIs against current docs before coding. Others are Dec 2026 installs.
8. **Backend lock-in:** Convex vs self-owned Postgres — your approval required (TECH_STACK.md).
9. **AI provider:** No pack decides this. `claude-api` skill exists if Claude is chosen; other providers are equally possible. Cost/quality decision is yours.

## Resources that should NOT be used for NEXUS AI
- Claude Motion video/Remotion/Manim/freelance packs (10 of 16 packs).
- Claude Design: Babylon, A-Frame/WebXR, PlayCanvas, PixiJS, Spline, Blender/Substance, Anime.js, React Spring, Locomotive, Barba, AOS, motion-framer.
- Anthropic: brand-guidelines, slack-gif-creator, academy-guide, discernment-nudge, docx/pptx/xlsx (for now).
- 21st: `21st-video`, publishing to 21st.dev.
- UI/UX Pro Max `design` external AI image APIs.
- Emil: write-swift, animate-expo (unless native app approved).
- Vercel: react-native skills, deploy/optimize until you ask.
- `pixelfx` (not in your 12) and all video-hub skills — separate domain.
- Existing devil-themed spaces as a codebase base.

## Installation summary (Phase 02, after approval — nothing installed now)
Already present: all 12 skill packs, Motion/GSAP starters, MCP configs, symlinks.
To install into the new NEXUS AI project only: Next.js + React + TypeScript + Tailwind + shadcn/ui (Radix), `motion`, `gsap`, `lucide-react` (icons), `sonner` (toasts); conditionally `three` + `@react-three/fiber` (+ drei) if 3D hero approved; `convex` if backend approved; dev: Playwright (webapp-testing), ESLint/Prettier, Vitest + convex-test if Convex chosen. Exact versions pinned at scaffold time from current registries — not guessed in this audit.
