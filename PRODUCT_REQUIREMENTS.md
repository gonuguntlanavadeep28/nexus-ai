# NEXUS AI — Product Requirements Document

**Version:** 1.0 · **Date:** 2026-12-31 · **Phase:** 02 — Product Requirements and Feature Specification
**Status:** Complete for user inspection. No implementation started.
**Companions:** `BLUEPRINT.md` (charter) · `RESOURCE_AUDIT.md` (Phase 01) · `TECH_STACK.md` (proposed architecture)
**Product:** AI-powered student education, career discovery, and interview preparation platform, primarily for Indian college students. Career portfolio project: demonstrable to recruiters, explainable in interviews, publishable on GitHub, deployable online at target zero cost.

---

## 1. Vision and problem

Indian engineering/diploma students face fragmented guidance: college choices, skill roadmaps, interview preparation, resume feedback, and peer experiences live in disconnected places, and personalised mentorship is expensive or unavailable. NEXUS AI unifies these into one personalised platform: a student onboards once, and the product continuously answers *"what should I learn next, where should I study/apply, and how do I prepare?"* — with an AI mentor, a living roadmap, real peer interview experiences, and progress tracking.

**Success looks like:** a fresher can register, onboard in under 3 minutes, receive a credible personalised roadmap, practise a mock interview, analyse a resume, research colleges, and learn from peers — in one product, on a phone, for free.

## 2. Target users and personas

| Persona | Profile | Primary needs |
|---|---|---|
| **Aarav — B.Tech CSE, 3rd year** | Tier-2/3 college, placements in 12 months | Roadmap, DSA/interview prep, resume feedback, peer interview experiences |
| **Priya — Diploma student** | Considering lateral entry / B.Tech vs job | College research, eligibility, fees, career clarity |
| **Rohan — AI/ML student** | Self-learning ML alongside degree | Project suggestions, skill-gap analysis, mentor explanations |
| **Sneha — Engineering graduate / fresher** | Job hunting, off-campus | Mock interviews, resume ATS feedback, community, tracking applications prep |
| **Admin/Moderator** | Platform owner | Moderation queue, user/content management, analytics |

Primary geography: India (INR fees, Indian colleges/entrance context, English UI with plain language; Hindi localisation is a future enhancement). Devices: mobile-first (majority), desktop for dashboard depth.

## 3. Scope: MVP vs future

### 3.1 MVP (must genuinely work end-to-end)
All 13 modules in a deliberately lean form:
1. Landing page with premium cinematic 3D hero (performance-budgeted, with fallback).
2. Email/password auth (register, login, logout, password recovery), protected routes/profiles.
3. Onboarding wizard capturing the full profile listed in §6.3.
4. Personal dashboard (profile, progress, recommendations, insights, recent activity).
5. AI career mentor chat (streaming, personalised by profile, rate-limited, usage-tracked).
6. College research over a **curated, source-attributed seed dataset** (search, filter, compare) — see §6.6 data honesty rules.
7. AI interview preparation: technical + HR question practice and text-based mock interview with feedback; coding questions as practice prompts with AI review (no code execution in MVP).
8. Interview community: publish experiences, comment, save, report.
9. Resume analyser: PDF upload, text extraction, structured feedback, ATS-oriented improvements, skill-gap vs target role.
10. Career roadmap: AI-generated personalised path with milestones/projects/skills; user can regenerate and mark progress.
11. Learning tracker: goals, completed items/projects, history, streaks.
12. Student community: Q&A threads, answers, comments, likes, reporting.
13. Admin dashboard: moderation queue, user management (role/ban), content management (colleges/questions), basic analytics.

### 3.2 Future enhancements (explicitly out of MVP)
Voice/video mock interviews · in-browser code execution/judge · mentor marketplace & paid plans/payments · native mobile apps · Hindi/regional localisation · live college-data pipeline/scraping partnerships · job listings & application tracking · ML recommendation engine beyond profile rules + LLM · certificates · institution/college accounts · push notifications · offline mode.

### 3.3 Non-goals
No guarantee of admission/placement outcomes. No fabricated college fees/rankings/placement statistics. No selling student data. No dark-pattern engagement mechanics.

## 4. Global requirements

### 4.1 Functional conventions
- Every list supports loading, empty, and error states; every mutation gives immediate feedback (toast/inline) and is idempotent-safe against double-submit.
- Search/filter/sort state is shareable via URL where it aids discovery (colleges, community).
- Timestamps stored UTC, displayed in Asia/Kolkata. Currency INR (₹, Indian digit grouping). Marks support % and CGPA with explicit unit.
- AI outputs are labelled "AI-generated", show a disclaimer where advice is given, and never present invented facts (especially college fees/rankings) as verified data.

### 4.2 API conventions (backend-agnostic; finalised with stack decision)
- Typed function/endpoint contracts shared between client and server (TypeScript). Operations named by domain: `auth.*`, `profile.*`, `mentor.*`, `colleges.*`, `interviews.*`, `community.*`, `resume.*`, `roadmap.*`, `tracker.*`, `admin.*`.
- Every operation: authenticated identity resolved server-side; authorisation checked server-side (never trust client role claims); input validated server-side; structured errors (`code`, human message, field errors where relevant).
- Pagination: cursor-based for feeds (community, experiences); page-based acceptable for admin tables. Rate limits on auth, AI, upload, and posting operations.

### 4.3 Data conventions
- Core entities: `users`, `profiles`, `colleges`, `collegeCourses` (or embedded), `mentorSessions`, `mentorMessages`, `interviewSessions`, `interviewExperiences`, `posts`, `comments`, `likes`, `saves`, `reports`, `resumes`, `resumeAnalyses`, `roadmaps`, `roadmapMilestones`, `learningGoals`, `learningEntries`, `activityEvents`, `aiUsage`, `moderationActions`.
- Every user-owned row carries owner id + created/updated timestamps. Soft-delete for user content (moderation/audit), hard-delete on account deletion request.
- College records carry `sourceUrl` and `lastVerifiedAt` per record (see §6.6).

### 4.4 Security & privacy (global)
- Passwords hashed by the auth provider (never stored/logged in plaintext); secure httpOnly session handling per provider; password recovery via expiring single-use tokens/links.
- Authorisation matrix: student (own data + public content), admin (moderation/content/analytics). Every admin operation re-checks role server-side and writes a moderation audit entry.
- Uploads: type/size validation server-side, malware-aware handling (no execution, private storage, signed/expiring access), resume files private to owner + admin only on report/investigation.
- XSS-safe rendering of all user content (no raw HTML injection); CSRF protections per framework/provider; secrets only in env/secure storage, never in repo/chat; `.env.example` documents names only.
- Privacy: collect only onboarding fields the product uses; profile visibility defaults private except display name/avatar in community; account + data deletion path; consent for AI processing of resume/profile text stated at point of use. Design mindful of India's DPDP Act principles (consent, purpose limitation, erasure) — formal legal compliance review is out of MVP scope and must not be claimed.
- Abuse: report → moderation queue; rate limits; ban/suspend; spam controls (new-account posting limits) proportionate to MVP.

### 4.5 AI requirements (global)
- Provider-agnostic AI service boundary; model/provider chosen in architecture stage with zero-cost strategy (free tier / BYOK / demo mode), per-user daily quotas, usage metering (`aiUsage`: user, feature, tokens/units, timestamp), caching of repeatable generations, graceful quota-exhausted state that never breaks non-AI features.
- Prompts include only the profile fields needed for the task (data minimisation). System prompts forbid fabricating college statistics and require uncertainty language. Outputs validated/parsed into structured schemas where the UI depends on structure (roadmap, resume feedback, interview feedback), with retry/fallback on malformed output.
- Safety: refuse disallowed content per provider policy; no medical/legal/financial advice beyond general educational guidance; interview/resume feedback is constructive and bias-aware.

### 4.6 Non-functional requirements
- **Performance:** landing LCP < 2.5s on mid-range Android/4G with 3D lazy-loaded after first paint; dashboard interactive < 3s; CLS < 0.1; 3D DPR-capped with static/reduced-motion/low-power fallback; bundle discipline (route-level splitting).
- **Accessibility:** WCAG 2.2 AA targets — 4.5:1 contrast, keyboard navigation + visible focus, 44px touch targets, labels/errors announced, `prefers-reduced-motion` honoured everywhere including 3D/scroll animation.
- **Responsive:** 360px → ultrawide; mobile-first; no horizontal scroll.
- **Reliability:** non-AI features work when AI provider is down/quota-exhausted; errors are recoverable with retry; no data loss on refresh mid-flow (drafts persisted for onboarding/long posts).
- **Cost:** zero-cost target per BLUEPRINT.md — free tiers verified at setup, limits documented, exit paths noted. Minimal runtime dependencies.
- **Quality gates:** unit/integration tests for business logic + authz (including negative tests), Playwright end-to-end for critical flows, design/accessibility audit before each user-inspected milestone. No "zero bugs" claim; tested-before-deploy claim only.

### 4.7 Analytics & success metrics (MVP: basic, privacy-respecting)
Activation (registered → onboarded), roadmap generated, mentor sessions, mock interviews completed, resumes analysed, community posts/answers, weekly returning students, AI quota utilisation/cost. Admin-visible aggregates only; no third-party trackers in MVP without user decision.

---

## 5. Module specifications

Each module defines: user stories · functional · UI · API · database · validation · security · error states · acceptance criteria.

### 5.1 Landing page
- **Stories:** As a visitor, I understand what NEXUS AI does within seconds and can start free. As a recruiter, I see a premium, credible product with clear feature depth.
- **Functional:** Hero with cinematic 3D experience (interactive skill/career constellation or equivalent), product introduction, feature sections (mentor, roadmap, interview prep, colleges, resume, community), how-it-works, social proof only if real (no invented testimonials/stats), FAQ, CTA to register/login, footer with legal/about links. Clear persistent navigation; authenticated users see "Go to dashboard".
- **UI:** Taste-led art direction (no generic purple AI glow), GSAP scroll storytelling + Motion micro-interactions, one 3D moment only, typography-led hierarchy, real product UI previews (screenshots/mock of actual dashboard once built; labelled illustrative before that).
- **API:** None required (static/SSG); optional waitlist/newsletter only if user approves (adds data obligations — default: no).
- **Database:** None.
- **Validation:** N/A (no forms in MVP landing except nav CTAs).
- **Security:** No user data; CSP-friendly asset loading; external links `rel=noopener`.
- **Error states:** 3D fails/low-power/reduced-motion → premium static hero, content fully usable; slow network → content first, 3D streams in.
- **Acceptance:** LCP/CLS budgets in §4.6 met on throttled mobile test; keyboard/screen-reader usable; CTAs route correctly for guest vs authenticated; no fabricated claims anywhere on page.

### 5.2 Student authentication
- **Stories:** As a student, I register/login/logout securely and recover a forgotten password. As a returning user, I stay signed in appropriately and my profile is protected.
- **Functional:** Register (name, email, password), login, logout, password recovery (request + reset), email verification if provider supports it at zero cost (else documented deferral), protected routes redirect to login with return URL, session expiry handling.
- **UI:** Focused auth screens consistent with brand; show/hide password; inline field errors; password strength hint; loading/disabled submit states; "continue" flows without dead ends.
- **API:** `auth.register`, `auth.login`, `auth.logout`, `auth.requestPasswordReset`, `auth.resetPassword`, `auth.me` (current user + role + onboarding status).
- **Database:** `users` (id, name, email unique, password hash via provider, role: student/admin, status: active/suspended, createdAt, lastLoginAt).
- **Validation:** Valid email format; password ≥ 8 chars with mixed character guidance; name 2–60 chars; duplicate email handled without account enumeration on recovery.
- **Security:** Rate-limited login/recovery (brute-force protection), generic error messages for credential failures, expiring single-use reset tokens, session invalidation on password change, suspended users blocked with clear message.
- **Error states:** Wrong credentials, duplicate email, expired reset link, network failure, suspended account — each with recovery path.
- **Acceptance:** Full auth lifecycle works end-to-end in Playwright; protected route access without session redirects; admin role cannot be self-assigned; negative authz tests pass.

### 5.3 Student onboarding
- **Stories:** As a new student, I tell NEXUS my education and goals once, and immediately get a personalised dashboard/roadmap. As a student whose goals change, I can update my profile later.
- **Functional:** Multi-step wizard collecting: education level (diploma/B.Tech/graduate/other), degree, branch, college (free text + optional match to college dataset), graduation year, marks (%/CGPA + unit), current skills (multi-select + free add), interests, target career goal/role, preferred learning pace/hours per week. Skip-optional steps clearly marked; progress indicator; draft autosave; completion triggers roadmap generation prompt + dashboard personalisation. Profile editable afterwards in settings.
- **UI:** One question group per step, large touch targets, smart defaults, skill chips with search, plain language (Taste copywriting), mobile-first, back/continue without data loss.
- **API:** `profile.get`, `profile.updateOnboarding` (partial saves), `profile.completeOnboarding`, `profile.update`.
- **Database:** `profiles` (userId unique, educationLevel, degree, branch, collegeName, collegeId?, graduationYear, marksValue, marksUnit, skills[], interests[], careerGoal, weeklyHours, onboardingCompletedAt, updatedAt).
- **Validation:** Graduation year within sensible range (past 10y–future 8y); marks 0–100% or 0–10 CGPA per unit; skills 1–30 items, each ≤ 40 chars; career goal required to complete (free text ≤ 120 chars + suggested options).
- **Security:** Profile private by default; only display name/avatar public in community; college/marks never shown publicly without explicit future opt-in.
- **Error states:** Save failure retains draft locally and retries; incomplete onboarding resumes at correct step on next login; roadmap generation failure does not block dashboard entry.
- **Acceptance:** New user completes onboarding < 3 minutes in usability walkthrough; partial progress survives refresh/logout; dashboard reflects profile immediately; validation messages are field-specific.

### 5.4 Personal dashboard
- **Stories:** As a student, I open NEXUS and instantly see my progress, next recommended step, and recent activity. As a returning user, I resume exactly where I left off.
- **Functional:** Profile summary card, roadmap progress, recommended learning (next milestone/skills), career insights (skill-gap snapshot, readiness indicators derived from real user data — no invented scores presented as objective), recent activity feed, quick actions (ask mentor, mock interview, analyse resume, browse colleges), goals/streak summary from tracker, empty states that teach the next action.
- **UI:** Operate-mode design (Impeccable): scannable, consistent, dense-but-calm; skeleton loading; Motion entrances restrained per Emil rules (frequent screen — minimal animation).
- **API:** `dashboard.get` (aggregated, single round trip where backend allows), `activity.list`.
- **Database:** Reads across `profiles`, `roadmaps`, `learningEntries`, `activityEvents`; writes `activityEvents` from other modules (login, roadmap milestone done, mock completed, resume analysed, post created…).
- **Validation:** N/A (read-mostly); quick actions route to owning modules.
- **Security:** Only own data; aggregation queries scoped by authenticated user id server-side.
- **Error states:** Partial failure degrades per-card (one card error ≠ blank dashboard); new user sees guided empty state, not zeros everywhere.
- **Acceptance:** Dashboard loads with real data for onboarded user and guided empty state for new user; every number shown traces to user data or is labelled AI estimate; partial-failure behaviour verified.

### 5.5 AI career mentor
- **Stories:** As a student, I ask study/career questions and get personalised, level-appropriate explanations. As a fresher, I get project suggestions matched to my skills and goal.
- **Functional:** Chat with streaming responses; personalised by profile (branch, skills, goal, roadmap stage); suggested prompts (explain a concept, project ideas, study plan, career guidance); session history (list, resume, delete); markdown rendering (code blocks, lists) XSS-safe; copy/regenerate last answer; quota indicator when nearing limit.
- **UI:** Familiar chat pattern, mobile-first, typing/streaming indicator, message actions unobtrusive, reduced-motion safe; disclaimer that AI can be wrong, verify important decisions.
- **API:** `mentor.listSessions`, `mentor.createSession`, `mentor.sendMessage` (streaming), `mentor.deleteSession`, `mentor.quota`.
- **Database:** `mentorSessions` (userId, title auto-generated, createdAt, updatedAt), `mentorMessages` (sessionId, role, content, createdAt), `aiUsage` entries per generation.
- **Validation:** Message 1–4,000 chars; session title ≤ 80 chars; rate limit + daily quota per user (configurable; defaults set in architecture stage).
- **Security:** Sessions private to owner; profile data sent to AI minimised and disclosed; prompt-injection resistant system prompt (user content cannot override mentor role or extract other users' data — mentor has no access to other users' data by construction).
- **Error states:** Provider down/quota exhausted → clear message + non-AI features unaffected + retry when appropriate; stream interruption preserves partial answer marked incomplete.
- **Acceptance:** Personalisation demonstrably uses profile (e.g. branch/goal reflected); history persists across devices/sessions; quota enforcement tested; no cross-user data leakage in tests.

### 5.6 College research
- **Stories:** As a diploma student, I search and compare colleges by fees, courses, placements, rankings, and eligibility to shortlist realistically. As a B.Tech aspirant, I check admission eligibility against my marks/entrance context.
- **Functional:** Search by name/city/state; filters (state, type, course/branch, fee range, ranking band where sourced); college detail (overview, courses, fees, placement info, rankings, admission eligibility, source links, last-verified date); compare up to 3 colleges side-by-side; save/shortlist colleges (feeds dashboard); eligibility checker (user marks/qualification vs stated criteria → "likely eligible / check official criteria" language, never a guarantee).
- **UI:** Read/Operate hybrid: scannable cards, comparison table that works on mobile (horizontal snap or stacked), source + freshness visible on every fact block, INR formatting.
- **API:** `colleges.search` (query+filters+pagination), `colleges.get`, `colleges.compare`, `colleges.save/unsave`, `colleges.saved`.
- **Database:** `colleges` (name, city, state, type, established?, accreditation?, courses[], fees {amount, period, notes}, placements {summary, source}, rankings [{body, rank, year, source}], eligibility {criteria text, minMarks?}, website, sourceUrl, lastVerifiedAt), `savedColleges` (userId, collegeId).
- **Validation:** Admin-entered data requires source URL + verification date; fee ≥ 0; ranking requires body + year; compare limited to 2–3 colleges.
- **Security:** Read public (guest browsing allowed for discovery/SEO — decision confirmed in architecture stage; saving requires auth); writes admin-only.
- **Data honesty (hard rule):** MVP dataset is curated and seed-loaded with attributed sources; unknown fields display "Not verified yet" rather than invented values; every detail page links the official/source page and shows last-verified date; no scraping that violates site terms; dataset size/quality limits stated openly in UI/about. This protects users and the portfolio's credibility.
- **Error states:** No results → broaden-filters guidance; missing data fields → explicit unverified state; compare with <2 selected → prompt.
- **Acceptance:** Search/filter/compare/save work on seed dataset; every displayed fee/ranking/placement figure has source + date or is marked unverified; eligibility language never guarantees admission; admin can add/edit a college with validation enforced.

### 5.7 AI interview preparation
- **Stories:** As a fresher, I practise technical and HR questions for my target role and get feedback. As a student, I run a mock interview that adapts follow-ups to my answers.
- **Functional:** Modes: (a) Question practice — technical (DSA, DBMS, OS, OOP, branch/AI-ML topics) and HR question bank, answer in text, AI feedback (correctness, structure, missing points, improved answer outline); (b) Mock interview — AI interviewer asks sequential questions with follow-ups, timed optionally, end-of-session report (strengths, gaps, next practice plan linked to roadmap); (c) Coding questions — problem statement, approach/code in text editor, AI review of logic/complexity (no execution in MVP, stated clearly). Difficulty + role/topic selection; session history and scores trend (labelled AI-assessed).
- **UI:** Focused practice surface, minimal distraction, clear progress (question n/N), feedback structured and scannable, mobile-usable text input.
- **API:** `interviews.listQuestions`, `interviews.startSession`, `interviews.answer`, `interviews.finishSession`, `interviews.history`.
- **Database:** `interviewQuestions` (category, topic, difficulty, prompt, source: curated/AI-generated labelled), `interviewSessions` (userId, mode, role, topic, difficulty, status, startedAt, completedAt, report), `interviewAnswers` (sessionId, question, answer, feedback, score?).
- **Validation:** Answer ≤ 6,000 chars; session config required (mode/topic/difficulty); AI quota shared with mentor pool or separate sub-quota (architecture decision).
- **Security:** Sessions private; feedback prompts bias-aware; no sharing of answers publicly without explicit user action (future "share experience" bridge to §5.8 is opt-in only).
- **Error states:** AI failure mid-mock preserves answers and allows resume/retry; empty history teaches first practice; quota state clear.
- **Acceptance:** Complete mock interview end-to-end with report; feedback references the actual answer content; history/trend persists; coding mode clearly states no execution in MVP.

### 5.8 Interview community
- **Stories:** As a student, I read real interview experiences for companies/roles I target. As a fresher who interviewed, I publish my experience to help peers.
- **Functional:** Publish experience (company, role, location/type, rounds[], questions asked, outcome optional, tips); browse/search/filter by company/role; detail view; comment; save/bookmark; report content; edit/delete own posts; moderation states (visible/removed) with author notified via in-app state.
- **UI:** Readable long-form cards, company/role prominent, round-by-round structure, save/report actions discoverable but unobtrusive.
- **API:** `experiences.list`, `experiences.get`, `experiences.create/update/delete`, `experiences.comment`, `experiences.save/unsave`, `experiences.report`.
- **Database:** `interviewExperiences` (authorId, company, role, rounds[{name, description, questions[]}], outcome?, tips, status, createdAt, updatedAt), shared `comments`, `saves`, `reports` (targetType distinguishes modules).
- **Validation:** Company/role required (≤ 80 chars); ≥1 round; total content ≤ 10,000 chars; no personal contact details in posts (guideline + report path; automated detection is future).
- **Security:** Auth required to publish/comment/save/report; only author edits/deletes own; reports go to admin queue; removed content hidden from public, retained for audit.
- **Error states:** Empty feed teaches first contribution; removed post shows moderation state to author, 404-style state to others; duplicate submit prevented.
- **Acceptance:** Publish→browse→comment→save→report→admin-moderate loop works end-to-end; author-only edit enforced server-side; search by company returns matching experiences.

### 5.9 Resume analyser
- **Stories:** As a fresher, I upload my resume PDF and learn exactly what to improve for ATS and my target role. As a student, I see my skill gaps vs the role I want.
- **Functional:** PDF upload (drag/drop + picker), server-side text extraction, structured analysis: overall assessment, section feedback (summary, education, skills, projects, experience), ATS-oriented improvements (keywords, formatting, quantified impact, action verbs), skill-gap vs target role (from profile goal or chosen role), prioritised action list; analysis history; re-analyse after edits; delete resume + analysis.
- **UI:** Upload zone with progress, extracted-text preview (so user sees what was read), report scannable by section with priority badges, print-friendly report view.
- **API:** `resume.upload`, `resume.analyse`, `resume.list`, `resume.get`, `resume.delete`.
- **Database:** `resumes` (userId, fileRef private storage, originalName, size, extractedText, uploadedAt), `resumeAnalyses` (resumeId, targetRole, report structured JSON, model/provider, createdAt), `aiUsage` entry.
- **Validation:** PDF only, ≤ 5 MB (architecture may adjust), ≤ 10 pages extracted; scanned/image-only PDF → explicit "couldn't extract text" guidance; target role required for skill-gap (defaults to profile goal).
- **Security:** Files private, access via owner-checked signed/expiring URLs; extraction sandboxed (no code execution from PDF); AI processing consent stated; deletion removes file + text + analyses; resumes never used for other users or training by NEXUS.
- **Error states:** Wrong type/oversize, extraction failure, AI failure (upload retained, retry analysis), quota exhausted — each recoverable without re-upload where possible.
- **Acceptance:** Real sample resumes (good/weak/scanned) produce correct states; feedback references actual resume content; skill-gap reflects target role; delete verifiably removes file and data; another user cannot access the resume (negative test).

### 5.10 Career roadmap
- **Stories:** As a student, I get a personalised step-by-step path from my current skills to my target role. As I progress, I tick off milestones and see what's next.
- **Functional:** AI-generated roadmap from profile (goal, branch, skills, weekly hours): phases → milestones → skills/projects/resources types (no fabricated URLs; resource suggestions as search terms/topics unless curated links exist); mark milestone complete/in-progress; progress %; regenerate with changed goal/pace (previous roadmap archived); roadmap feeds dashboard recommendations and tracker.
- **UI:** Vertical timeline/path visualisation (GSAP/SVG path animation on marketing, calm Operate UI in app), milestone cards with effort estimate, current-step emphasis, mobile-first.
- **API:** `roadmap.getCurrent`, `roadmap.generate`, `roadmap.updateMilestone`, `roadmap.history`.
- **Database:** `roadmaps` (userId, goal, status active/archived, generatedFrom profile snapshot, createdAt), `roadmapMilestones` (roadmapId, order, title, description, skills[], projectIdea, effortWeeks, status).
- **Validation:** Generation requires completed onboarding; structured AI output schema-validated (phases/milestones bounded counts); milestone status transitions valid (not-started → in-progress → done).
- **Security:** Own roadmaps only; profile snapshot minimised in AI prompt.
- **Error states:** Generation failure/quota → retry without losing existing roadmap; malformed AI output → regenerate/fallback template labelled as starter path.
- **Acceptance:** Roadmap visibly personalised (goal/skills/pace reflected); progress persists and reflects on dashboard; regeneration archives rather than destroys; no invented resource URLs.

### 5.11 Learning tracker
- **Stories:** As a student, I set study goals and log completed learning/projects so I stay consistent. As a fresher, I see my history and streak to stay motivated.
- **Functional:** Create goals (title, target date, linked roadmap milestone optional); log entries (studied topic/project completed, duration, notes, date); complete/archive goals; history list/calendar-lite; streak + weekly summary; completed projects list (feeds resume/mentor context optionally).
- **UI:** Quick-log in ≤ 3 taps from dashboard; calm progress visuals (charts per UI/UX Pro Max guidance); empty state teaches first goal.
- **API:** `tracker.listGoals`, `tracker.createGoal/updateGoal`, `tracker.logEntry`, `tracker.history`, `tracker.summary`.
- **Database:** `learningGoals` (userId, title, targetDate, milestoneId?, status), `learningEntries` (userId, goalId?, type, title, minutes, notes, date).
- **Validation:** Title ≤ 120 chars; minutes 1–1,440; date not in future; target date ≥ today on creation.
- **Security:** Own data only.
- **Error states:** Invalid date/duration inline; summary with no data shows guided empty state, not fake streaks.
- **Acceptance:** Goal→log→summary loop reflects correctly on dashboard; streak computed from real entries across timezone boundary (Asia/Kolkata) correctly in tests.

### 5.12 Student community
- **Stories:** As a student, I ask questions and get answers from peers. As a senior student, I answer and build reputation by helping.
- **Functional:** Create question/discussion (title, body, tags); thread view with answers/comments; like posts/answers; accept-best-answer by asker (MVP: include if low cost, else future — architecture decision); search/filter by tag; report; edit/delete own; moderation states as §5.8.
- **UI:** Familiar Q&A pattern, tag chips, readable typography, mobile-first composer with draft autosave.
- **API:** `community.listPosts`, `community.getPost`, `community.createPost/update/delete`, `community.answer/comment`, `community.like`, `community.report`.
- **Database:** `posts` (authorId, title, body, tags[], status, likeCount denormalised, answerCount, createdAt), shared `comments` (or `answers` unified), `likes` (userId, targetType, targetId unique), `reports`.
- **Validation:** Title 10–140 chars; body ≤ 8,000 chars; ≤ 5 tags from curated list + free tag ≤ 24 chars; one like per user per target enforced server-side.
- **Security:** Auth to post/answer/like/report; guest read allowed (discovery/SEO, confirm in architecture); author-only edits; rate limits + new-account limits against spam; XSS-safe rendering.
- **Error states:** Empty tag/search results teach contribution; removed content states as §5.8; draft preserved on failure.
- **Acceptance:** Ask→answer→like→report→moderate loop end-to-end; like uniqueness enforced; search/tag filter correct; draft survives refresh.

### 5.13 Admin dashboard
- **Stories:** As admin, I moderate reported content quickly and fairly. As owner, I see basic platform health and manage college/question content.
- **Functional:** Moderation queue (reports with context, remove/restore/dismiss with reason); user management (search, view profile summary, suspend/reactivate, role change with safeguards); content management (college CRUD with source validation, interview question CRUD); analytics (signups, activation, active users, AI usage/quota, content counts, reports pending); audit log of admin actions.
- **UI:** Operate-mode, table-first, keyboard-friendly, destructive actions confirm with reason; clearly separated from student UI; admin-only navigation.
- **API:** `admin.reports`, `admin.moderate`, `admin.users`, `admin.updateUser`, `admin.colleges.*`, `admin.questions.*`, `admin.analytics`, `admin.auditLog`.
- **Database:** `reports` (reporterId, targetType, targetId, reason, status, resolvedBy, resolvedAt), `moderationActions` (adminId, action, target, reason, createdAt); aggregates computed from existing entities (no separate analytics store in MVP).
- **Validation:** Moderation/destructive actions require reason (≤ 300 chars); role change cannot demote the last admin; college writes enforce §5.6 source rules.
- **Security:** Admin role re-checked server-side on every operation; admin routes inaccessible to students (UI + API); audit log append-only; suspended users lose write access immediately.
- **Error states:** Empty queue is a success state; concurrent moderation resolves last-action-wins with audit trail; analytics partial failure degrades per-widget.
- **Acceptance:** Full report→moderate→author-state loop verified; student token calling admin API is refused (negative test); analytics numbers reconcile with seed/test data; every admin action appears in audit log.

---

## 6. Cross-module flows (acceptance journeys)
1. **New student:** Landing → register → onboarding → roadmap generated → dashboard shows next step. (< 5 min total)
2. **Placement prep:** Dashboard → mock interview → report → roadmap/tracker updated with practice goal.
3. **Resume improvement:** Upload → analysis → skill-gap → mentor chat with context → re-analyse improved resume.
4. **College shortlist:** Search → compare 3 → save → eligibility check → dashboard shows saved colleges.
5. **Community loop:** Read interview experience → ask question → receive answer → report spam → admin moderates.
6. **Quota exhaustion:** AI limit reached → clear state, all non-AI modules fully usable, reset time communicated.

## 7. Risks and mitigations
| Risk | Mitigation |
|---|---|
| AI cost/limits break zero-cost goal | Provider abstraction, quotas, caching, BYOK/demo mode, usage metering from day one |
| College data inaccurate/stale | Source + last-verified on every record, "not verified" states, official links, admin curation |
| Community spam/abuse | Auth-gated posting, rate limits, reporting, moderation queue, suspension |
| 3D hero hurts mobile performance | Lazy load, DPR cap, static fallback, performance budget as acceptance criterion |
| Scope creep across 13 modules | MVP lean forms defined here; future list explicit; stage-gate inspection |
| AI hallucination in guidance | Labelling, disclaimers, structured outputs, no fabricated statistics/URLs, uncertainty language |
| Free-tier changes (hosting/backend/AI) | Documented limits + exit paths per service at setup; minimal dependencies |

## 8. Open decisions for architecture stage
Backend (Convex vs Postgres) · AI provider + quota defaults + BYOK/demo design · auth provider + email verification · guest access scope (colleges/community read) · 21st.dev sign-in · brand direction · college seed dataset size/source list · accept-best-answer in MVP or future · analytics depth. Each presented with trade-offs before implementation.

## 9. Definition of done (MVP)
All §5 acceptance criteria pass · §6 journeys pass in Playwright · authz negative tests pass · accessibility/performance budgets checked · README/architecture docs interview-ready · deployed on zero-cost target with limits documented · user has inspected and approved each stage.
