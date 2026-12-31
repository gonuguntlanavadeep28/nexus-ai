# NEXUS AI — Owner's Learning Guide

**For:** Deepu (owner of NEXUS AI)
**Live app:** https://nexus-ai-murex-two.vercel.app
**Code:** https://github.com/gonuguntlanavadeep28/nexus-ai
**Admin email:** navadeepg842@gmail.com

You said honestly: "I only pasted prompts. I don't know how the app works. I have to learn everything."
This guide is your textbook. Read it slowly. One section per day is fine.
Every technical word is explained the first time. Short sentences. Real examples from your own app.

> **Golden rule:** You do not need to memorise everything in one day.
> You need to understand the map first. Details come later, one by one.

---

## 1. The Whole Story in One Page

On 31 December 2026, in one evening, NEXUS AI went from an idea to a live product.
It was built in 12 phases. A "phase" means one stage of work. After each phase, you checked the result. Then you gave the next prompt. This method is called **stage-gate development**. Big companies also work like this.

| Phase | What happened | What you got |
|---|---|---|
| 01 | Checked tools and resources on the computer | RESOURCE_AUDIT.md, TECH_STACK.md |
| 02 | Wrote product requirements (what the app must do) | PRODUCT_REQUIREMENTS.md — 13 modules |
| 03 | Designed system architecture and database | SYSTEM_ARCHITECTURE.md, DATABASE_DESIGN.md, API_CONTRACTS.md |
| Design | Made design concepts A–H. You approved Concept H (black + lime) | DESIGN_SYSTEM.md, prototype |
| 04 | Created the real project, design system, components | Next.js app skeleton, landing page |
| 05 | Built full landing page with 3D chrome hero | "Your Education. Your Skills. Your Future." |
| 06 | Real login/register + onboarding + dashboard | Supabase Auth connected, live database |
| 07 | AI Intelligence Engine (10 AI features) | Mentor chat, AI tools, Demo mode |
| 08 | College Research + Interview Community | 20 real colleges with sources, experiences |
| 09 | Resume Analyser, Interview Prep, Roadmap | PDF upload, rubric scoring, milestones |
| 10 | Community, Notifications, Admin dashboard | Discussions, bell, /admin control |
| 11 | Security and QA audit (attack testing) | SECURITY_AUDIT.md, TEST_REPORT.md, bug fixes |
| 12 | Deployment | GitHub repo + Vercel live link + Android APK |

**Important honest facts:**

- The app is real. Real database. Real users. Real security tests.
- AI is currently in **Demo mode** (clearly labelled). It becomes live Gemini AI when you add your Gemini API key in Vercel.
- College fees and placements are **not verified yet**, so the app honestly shows "Information not verified". We never invented numbers.
- Email confirmation is OFF for development. Turn it ON with SMTP before public launch.

---

## 2. The Big Picture

Think of NEXUS AI like a **restaurant**:

- **Customer** = student with a phone or laptop.
- **Waiter + kitchen counter** = Vercel server. It takes orders and serves food.
- **Kitchen store room + locker room** = Supabase database. It stores everything safely.
- **Outside chef consultant** = Gemini AI. Called only when AI help is needed.
- **Recipe book kept in a library** = GitHub. It stores all the code safely.
- **Takeaway box** = Android APK. Same food, packed for Android phones.

```mermaid
flowchart TB
  USER["Student phone / browser<br/>or Android APK"]
  VERCEL["Vercel server<br/>Next.js website + API routes"]
  SUPA["Supabase (Mumbai)<br/>PostgreSQL database + Auth + Storage"]
  GEM["Gemini AI (optional)<br/>only when API key is added"]
  GH["GitHub<br/>stores all code"]
  USER -->|"opens link, clicks, types"| VERCEL
  VERCEL -->|"checks login, reads/writes data"| SUPA
  VERCEL -.->|"AI questions"| GEM
  GH -->|"code is deployed from here"| VERCEL
```

Plain words:

1. Student opens https://nexus-ai-murex-two.vercel.app
2. **Vercel** sends the website pages. Vercel is a hosting company. "Hosting" means renting a computer that is always ON, so anyone in the world can open your app.
3. When the student logs in or saves data, the Vercel server talks to **Supabase**.
4. **Supabase** is your backend company. Backend means the hidden part: database, login system, file storage.
5. For AI answers, the server can call **Gemini** (Google's AI). Only if you add the key.
6. **GitHub** stores the code. If your laptop dies, code is safe on GitHub.
7. The **APK** is a small Android app. Inside it, a WebView (a browser window inside an app) opens the same live website. So APK and website are always identical.

**Your Supabase project:** reference `czjoypdanbjjsoxijlka`, region Mumbai (`ap-south-1`). Mumbai is close to Indian users, so the app feels fast.

---

## 3. Software and Tools Used

A "framework" is a ready-made skeleton. You do not build a house from raw bricks. You use pillars, doors, windows already made. Frameworks are like that.

| Tool | What it is (simple) | Why we chose it | Where it lives |
|---|---|---|---|
| **Next.js 16.5.3** | Main framework. Builds website pages AND server API in one project | One codebase, fast, free on Vercel, industry standard | `app/` folder |
| **React 19.3.1** | Library for building screens from small pieces called components | Buttons, cards, nav — reused everywhere | `app/src/` |
| **TypeScript** | JavaScript with type checking. Catches mistakes before running | Fewer bugs, professional standard | All `.ts` / `.tsx` files |
| **Tailwind CSS 4.3** | Styling with small utility classes like `bg-black text-white` | Fast, consistent design | `app/src/app/globals.css` + classes |
| **shadcn/ui + Radix** | Ready accessible components: dialog, dropdown, tooltip | Professional behaviour, keyboard support | `app/src/components/` |
| **Lucide** | Icon library | Clean icons, no emoji icons | Used in components |
| **Motion 15** | Animation library for buttons, cards, page transitions | Smooth micro-interactions | Components |
| **GSAP 3.15** | Animation library for scroll effects | Landing page scroll reveals | Landing sections |
| **Three.js + React Three Fiber** | 3D graphics in browser (WebGL) | Liquid-chrome torus knot hero | Hero component |
| **Zod 4** | Validation library. Checks user input shape on server | Stops bad/forged data | `app/src/lib/validations/` |
| **Supabase** | Backend service: database + auth + storage | Free tier, PostgreSQL, security built in | supabase.com dashboard |
| **PostgreSQL** | The database engine inside Supabase | World's most trusted open-source database | Supabase servers, Mumbai |
| **Vercel** | Hosting for Next.js apps | Free Hobby plan, automatic HTTPS, fast CDN | vercel.com dashboard |
| **GitHub** | Code storage + version history | Portfolio proof, backup, deployment source | github.com/gonuguntlanavadeep28/nexus-ai |
| **unpdf 3.1.1** | Reads text from PDF files on server | Resume text extraction | Resume API |
| **Sonner** | Toast messages (small success/error popups) | User feedback | App shell |
| **Playwright** | Automated browser testing robot | Tests desktop/tablet/mobile like a real user | `app/tests/` |
| **Android WebView (Java)** | Browser window inside Android app | APK with all features, tiny 34 KB | `android/` folder |

**Words to learn:**

- **Frontend** = what user sees (pages, buttons, colours).
- **Backend** = hidden server logic (login checks, database, AI calls).
- **API** = a door between frontend and backend. Frontend sends a request. Backend sends a response. Example: `POST /api/v1/ai/chat`.
- **Component** = one reusable screen piece. Example: one college card.
- **Deploy** = publish code to the live server so the world can use it.
- **Repository (repo)** = project folder on GitHub with full history.

---

## 4. How a Click Travels

This is the most important section. If you understand these 6 flows, you understand the app.

### 4.1 Register / Login flow

1. Student opens `/register`, types email + password.
2. Browser sends this to Supabase Auth (the login department).
3. Supabase creates a user in its protected `auth.users` table. Password is stored **hashed** (scrambled one-way). Nobody can read the real password. Not even you.
4. A database trigger automatically creates a row in `public.profiles` for the new user. Role = `student`, status = `active`.
5. Supabase gives the browser a **session cookie**. A cookie is a small ID card stored in the browser. It proves "I already logged in."
6. Student completes onboarding (education, marks, skills). Answers save into `student_profiles` table.
7. Next visit: cookie is checked on the server. If valid, dashboard opens directly.

### 4.2 Dashboard data flow

1. Student opens `/dashboard`.
2. Server checks cookie → gets user ID from session. **Never** from browser-sent data. Browser can lie. Session cannot.
3. Server reads `profiles` + `student_profiles` + milestones + activity for that user ID only.
4. Page shows real data: name, goal, profile completeness, skills.
5. Profile completeness is a simple rule-based percentage. Labelled honestly: "Profile-based, not an AI score."

### 4.3 AI Mentor flow

1. Student types a question in `/mentor`.
2. Browser sends question to `/api/v1/ai/chat` on Vercel server.
3. Server checks: logged in? Input length OK? Daily quota left? Rate limit OK?
4. Server loads student's own profile (skills, goal) as context. Only own profile. Never another student's.
5. If Gemini key is configured: server calls Gemini API with guardrail instructions. If no key: Demo provider creates a labelled demo answer from profile data.
6. Answer is validated, saved in `mentor_messages`, usage counted in `ai_usage_events`.
7. Browser shows answer with Demo badge if demo mode.

### 4.4 Resume upload flow

1. Student drops a PDF (max 5 MB) on `/resume`.
2. Server checks file type by magic bytes (`%PDF` signature inside file), not just name. Fake PDFs are rejected.
3. `unpdf` extracts text on the server. Max 30 pages. Max 10 analyses per day (abuse protection).
4. Deterministic checks run: sections present? Skills found? Quantified bullets? Job-description keyword match?
5. AI/demo creates structured report. Score labelled "AI-assessed estimate".
6. PDF file saves into private Supabase Storage bucket `resumes`, path `{user_id}/{uuid}.pdf`.
7. Only the owner can download it, through a signed URL that expires in 60 seconds.

### 4.5 College search flow

1. Anyone (even guest, no login) opens `/colleges`.
2. Server reads `colleges` table where `published = true`.
3. Search/filter by name, city, state, branch, type.
4. Each card shows source name + source URL + verification date.
5. Unverified fields show "Information not verified". No invented fees. No invented placements.
6. Logged-in student can save colleges and compare up to 3.

### 4.6 Admin flow

1. You log in with navadeepg842@gmail.com.
2. You open `/admin`.
3. Server checks your `profiles` row: role must be `admin` AND status `active`. This check happens on the server for every admin page and every admin API.
4. A student opening `/admin` gets blocked (403). A forged role header is ignored — tested in Phase 11.
5. Every admin action (suspend user, remove post, edit college) writes a row in `moderation_actions` audit log. Audit log = permanent record of who did what, when.


---

## 5. Database Deep Dive

### 5.1 Basic words

- **Database** = organised storage for data. Like a bank locker room with labelled lockers.
- **Table** = one Excel sheet. Example: `profiles` table.
- **Row** = one record in the sheet. Example: one student.
- **Column** = one field. Example: `email`, `role`, `status`.
- **SQL** = language to talk to database. Example: `select * from profiles;` means "show all rows from profiles."
- **PostgreSQL** = the database software. Supabase runs it for you.
- **Migration** = a numbered SQL file that changes database structure. Like numbered steps in a building plan. 0001 first, then 0002, and so on. Never edit an old migration. Add a new one.
- **Seed** = starting data inserted once. Our seed = 20 colleges.

### 5.2 Main tables and their jobs

**Identity (who is the user?)**

| Table | Job |
|---|---|
| `auth.users` | Supabase-managed login table. Email + hashed password. You never edit this directly. |
| `profiles` | Public identity: display name, role (`student`/`admin`), status (`active`/`suspended`) |
| `student_profiles` | Private data: education, marks (SSC/Intermediate/B.Tech), skills, interests, goal |
| `activity_events` | Recent activity shown on dashboard |
| `user_ai_credentials` | Reserved for bring-your-own-key. No client access. Service-role only. |

Why two profile tables? Public name can be shown in community. Marks are private. Separation = privacy by design.

**Colleges**

| Table | Job |
|---|---|
| `colleges` | College name, city, state, type, established year, overview, source URL, verification date, published flag |
| `college_courses` | Courses offered, with source fields |
| `college_rankings` | Ranking rows, with source fields |
| `college_placements` | Placement rows, with source fields (currently empty — unverified) |
| `saved_colleges` | Which student saved which college |

Rule: every factual row carries source name + source URL + verification date + academic year. No source = app shows "Information not verified".

**AI**

| Table | Job |
|---|---|
| `mentor_sessions` | One chat conversation |
| `mentor_messages` | Each message in the chat |
| `ai_usage_events` | Every AI call counted (who, feature, mode demo/live, tokens) |
| `ai_quota_config` | Daily limit settings |

**Interviews**

| Table | Job |
|---|---|
| `interview_sessions` | One practice session (topic, difficulty, role) |
| `interview_questions` | Questions asked in session |
| `interview_answers` | Student answers + rubric scores |
| `interview_experiences` | Community-shared real interview experiences |
| `experience_questions` | Questions inside an experience |

**Resume / Roadmap / Learning**

| Table | Job |
|---|---|
| `resumes` | Resume file record (name, size, pages, storage path) |
| `resume_analyses` | Analysis report + score breakdown |
| `roadmaps` | Generated career roadmap |
| `roadmap_milestones` | Each milestone + status (done / in-progress) |
| `learning_goals`, `learning_entries` | Learning tracker data |

**Community / Admin**

| Table | Job |
|---|---|
| `community_posts` | Discussion and Q&A posts |
| `comments` | Comments and replies (threaded one level) |
| `likes`, `saves` | Like and save toggles |
| `reports` | User reports on bad content |
| `notifications` | Bell notifications per user |
| `moderation_actions` | Audit log of every admin/moderation action |

### 5.3 Relationships

Tables connect with **IDs**. An ID is a unique number/text for each row, like Aadhaar for a row. We use UUIDs (long random IDs).

Example: `student_profiles.user_id` points to `profiles.id`. One profile → one student profile.
Example: `comments.post_id` points to `community_posts.id`. One post → many comments.
This pointing column is called a **foreign key**.

### 5.4 Row Level Security (RLS) — the locker rule

RLS is the most important security idea in your app.

**Analogy:** Bank locker room. Every customer has one locker. Your key opens only your locker. Even if you walk to another locker and try, it will not open. The bank guard (database) checks every time.

In NEXUS AI, every table has RLS policies. A **policy** is a rule written in SQL. The database itself enforces it. Even if app code has a bug, database still blocks wrong access. This is called **defence in depth** (two locks on one door).

Real policy from your migration `0004_rls_policies.sql`:

```sql
create policy student_profiles_all_own on public.student_profiles for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
```

Plain English: "For student_profiles table, a user can read/write a row **only if** the row's `user_id` equals their own login ID (`auth.uid()`)."

Another real policy:

```sql
create policy colleges_select_public on public.colleges for select
  using (is_published or public.is_admin());
```

Plain English: "Anyone can read a college **only if** it is published, or the reader is admin."

And profile protection stops role escalation (student making themselves admin):

```sql
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()) ...);
```

Plain English: "You can edit your own profile, but you cannot change your own role or status."

We tested this live with two users: cross-user read/update/delete all blocked. 13/13 RLS checks passed.

### 5.5 The SQL files you pasted

You pasted these files into Supabase SQL Editor, one by one. Now learn what each did:

| File | What it created |
|---|---|
| `0001_extensions_enums_helpers.sql` | Extensions (pgcrypto for UUIDs, pg_trgm for search), enum types (fixed value lists like role), helper functions `is_admin()`, `is_active_user()` |
| `0002_core_tables.sql` | profiles, student_profiles, colleges family, trigger that auto-creates profile on signup |
| `0003_product_tables.sql` | 23 product tables: mentor, interviews, resumes, roadmaps, community, notifications, reports |
| `0004_rls_policies.sql` | RLS locker rules for every table |
| `0005_phase06_onboarding_profile.sql` | Onboarding columns: state, SSC/Intermediate/B.Tech marks, preferred roles. Fixed an RLS recursion bug |
| `0006_phase07_ai_engine.sql` | AI usage metering function `record_ai_usage()` |
| `0007_phase08_colleges_community.sql` | College source fields, experience questions, indexes, grants |
| `0008_phase09_career_modules.sql` | Private `resumes` storage bucket + own-folder policies |
| `0009_phase10_community_notifications_admin.sql` | Discussion categories/Q&A, notification triggers, audit metadata |
| `0010_phase11_security_hardening.sql` | Suspended admin loses database admin rights |
| `seed_colleges.sql` | 20 real colleges from official sources |

Combined one-paste files you used are in `app/docs/` (for example `phase10-setup.sql`). Originals are in `supabase/migrations/`.

### 5.6 Functions and triggers

- **Function** = saved SQL program inside database. Call it, it does work.
- **Trigger** = automatic function. It runs when an event happens. Like a doorbell: press → sound automatically.

Your important ones:

1. **`is_admin()`** — answers true/false: "Is current user an active admin?" Used inside many RLS policies. After migration 0010:
   ```sql
   select 1 from public.profiles p
   where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
   ```
2. **`record_ai_usage()`** — counts AI usage. It stamps `auth.uid()` itself, so a user cannot fake usage for another user. It is `security definer`, meaning it runs with owner rights but only does this one safe job.
3. **Notification triggers** — when someone comments on your post, database automatically creates your notification. Clients cannot forge notifications for other users.
4. **Signup trigger** — new auth user → profile row created automatically.

### 5.7 File storage

- **Bucket** = a folder in Supabase Storage. Your bucket: `resumes`. It is **private**.
- File path: `{user_id}/{uuid}.pdf`. Each student has their own folder.
- Storage policies: you can access only your own folder.
- **Signed URL** = temporary link with expiry (60 seconds). Server first checks ownership, then creates signed URL for download. Link dies after 60 seconds. Sharing it later does not work.

### 5.8 How to view and edit data safely

In Supabase dashboard (supabase.com → your project `nexus-ai`):

- **Table Editor** (left sidebar): view tables like Excel. Safe to look. 
  - ✅ Do: check user count, check a college row, verify a report.
  - ❌ Don't: delete rows casually. Don't edit `auth.users`. Don't change roles here except your own admin promotion method.
  - ⚠️ Editing live data is editing real student data. No undo button.
- **SQL Editor**: run SQL queries. Safe first query:
  ```sql
  select count(*) from public.profiles;
  ```
  This only counts. It changes nothing. Learn `select` first. `update` and `delete` are dangerous — always ask Muse first, and always use a `where` condition.
- **Authentication → Users**: see registered emails. This is where you created your admin account.
- **Storage**: see `resumes` bucket. Do not download student resumes. Privacy.
- **Backups**: Supabase free tier has limited backup. For safety, export important tables occasionally (Table Editor → export CSV), or ask Muse to make a backup script.
- **Never share the service-role key.** It bypasses all RLS. It is the master key to the locker room. We do not use it in the app at all.

---

## 6. Security Explained Simply

| Idea | Simple meaning | In NEXUS AI |
|---|---|---|
| **Authentication** | Proving who you are (login) | Supabase Auth, email + hashed password |
| **Authorisation** | What you are allowed to do | Student vs admin, own-row RLS |
| **Session / cookie** | ID card after login | Secure cookie, checked on server |
| **Server-side check** | Guard checks at the gate, not trusting visitor's word | Role read from database, never from browser |
| **XSS** | Attacker injects script into page to steal data | HTML stripped, text-only rendering, CSP headers |
| **SQL injection** | Attacker types SQL code into search box to trick database | Parameterised queries; input treated as text, never code |
| **CSRF** | Fake website tricks your logged-in browser into doing actions | Origin check on mutations + SameSite cookies |
| **Rate limit** | Max actions per time, stops spam/abuse | 5 posts/day, 10 resume analyses/day, AI quotas |
| **Validation (Zod)** | Checking input shape before use | Every API validates; forged `user_id` rejected with 400 |
| **Secrets / env vars** | Keys stored outside code | `.env.local` locally, Vercel dashboard in production |
| **Audit log** | Permanent record of admin actions | `moderation_actions` table |

**Publishable key vs service-role key:**

- **Publishable (anon) key** = public name board of the bank. It identifies the project. Safe in browser because RLS still guards every locker.
- **Service-role key** = master key. Opens every locker. Never in browser, never in GitHub, never in chat. Your app does not use it.

Phase 11 attacked your own app: forged tokens, expired sessions, cross-user IDOR (changing IDs in URL), XSS payloads, SQL injection strings, oversized uploads, prompt injection. All blocked. Details: SECURITY_AUDIT.md.

---

## 7. AI Explained

**Provider-independent design:** Your app does not depend on one AI company. It speaks the OpenAI-compatible format. Gemini, Groq, OpenAI, or local Ollama can plug in by changing env vars only. Like a charger with standard USB-C port.

**Demo mode vs Live mode:**

- **Demo mode (current):** No API key configured. A deterministic demo provider builds answers from student profile + curated question bank (99 interview questions). Every screen labels it Demo. Cost ₹0. Never presented as real AI.
- **Live mode:** You add `AI_PROVIDER_API_KEY` (your Gemini key) in Vercel dashboard. Server calls `gemini-3.5-flash-lite` (verified working). Answers become real AI. APK gets it automatically too.

**Why key only in Vercel:** API key = money + identity. In browser, anyone can steal it. On server, nobody sees it. Your key lives in secure storage; even Muse cannot export it into the app. Only you paste it in Vercel.

**Quotas and cost control:** Daily per-user limits (live 20/day, demo 100/day, configurable), burst limit 10/minute, input length caps, usage metering table. Free Gemini quota can change; app falls back gracefully.

**Guardrails:** System instructions tell AI: never invent college fees/placements/admissions, separate facts from suggestions, use uncertainty language, no fake citations. Student profile is fenced as untrusted data (prompt-injection hardening from Phase 11). AI scores always labelled estimates.


---

## 8. How the Live Link Was Generated

A prompt became a link through these steps:

1. **Code written** in `~/workspace/nexus-ai/app/` (Next.js project).
2. **Git repository created** locally. Git = version history system. Every commit = saved snapshot with message.
3. **GitHub repo created by you:** gonuguntlanavadeep28/nexus-ai (public). Muse app was granted access to all repositories.
4. **Code pushed** to GitHub: 211 text files. Secrets scanned first — `.env.local` ignored by `.gitignore`, zero keys in repo. Screenshot PNGs excluded (push limit); hero images stored as base64 text and decoded at build time.
5. **Vercel project created:** `nexus-ai` on free Hobby plan.
6. **Environment variables set in Vercel:** Supabase URL, publishable key, app URL, AI provider/model/limits. No AI key yet, no service-role key.
7. **Build:** Vercel runs `npm run build`. Next.js compiles TypeScript, bundles pages, optimises. Build must pass or deployment stops.
8. **Domain assigned:** Vercel gives free subdomain `nexus-ai-murex-two.vercel.app`. HTTPS certificate automatic (the lock icon). Custom domain can be added later (paid domain, optional).
9. **Connection test:** Landing 200, colleges 200 with real data, login 200, unauthenticated API 401, security headers present.
10. **APK built:** Small Java Android app (34 KB) with WebView opening the live URL. Hardware acceleration on, PDF file chooser, session cookies persist, `/admin` stays inside app.

**How updates deploy:** Change code → push to GitHub / redeploy on Vercel → new build → live in minutes. Website update = APK update automatically, because APK loads the live site. No APK reinstall needed for site changes.

**Your remaining 2 setup steps:**

1. Supabase → Authentication → URL Configuration: Site URL `https://nexus-ai-murex-two.vercel.app`, Redirect URL `https://nexus-ai-murex-two.vercel.app/auth/callback`.
2. Vercel → nexus-ai → Settings → Environment Variables: add `AI_PROVIDER_API_KEY` with Gemini key → redeploy. Live AI ON.

---

## 9. Maintenance Handbook

### Daily (2 minutes, when users are active)
- Open live site. Login works?
- Open `/admin`. Check open reports count.
- Clear report queue: dismiss or remove bad content.

### Weekly (10 minutes)
- `/admin` overview: new users, posts, AI usage trend.
- Vercel dashboard → project → check deployments are READY, check runtime errors/logs if users complained.
- Supabase dashboard → check database size and auth user count vs free limits.

### Monthly (30 minutes)
- Export backup: important tables to CSV, or ask Muse for backup.
- Review college data: add verified colleges via `/admin/colleges` (source URL + date mandatory). Goal 30–50 records with verified fees/placements from official sources.
- Check dependency updates and `npm audit` (ask Muse).
- Review free-tier limits: Vercel Hobby, Supabase Free, Gemini free quota. Limits can change.

### Common admin tasks
- **Add/edit college:** `/admin/colleges` → create/edit → source name, source URL, verification date required → publish.
- **Suspend abusive user:** `/admin/users` → search → suspend. They lose access. You cannot suspend yourself or remove the last admin (safeguards).
- **Make another admin:** `/admin/users` → promote. Only for people you fully trust.
- **Moderate content:** `/admin/reports`, `/admin/community`, `/admin/moderation` → remove/restore. Reporter and author get notifications.

### Keys and safety
- Rotate (change) keys if leaked: Supabase dashboard → Settings → API; Gemini key in Google AI Studio; update Vercel env vars; redeploy.
- Never paste secret keys in chat, GitHub, screenshots, or WhatsApp.
- Keep your admin password strong and unique. You are the master account.

### Costs
Current cost: ₹0. Vercel Hobby free, Supabase free, GitHub free, Gemini free tier (when key added). Risks: Supabase free project may **pause after inactivity** (open dashboard to unpause), free limits can change, traffic growth may need paid plans later. No paid plan will be enabled without your permission.

### Troubleshooting

| Problem | Likely cause | Fix |
|---|---|---|
| Site not opening | Vercel deployment failed or paused | Vercel dashboard → deployments → check latest status/logs |
| Login fails for everyone | Supabase project paused (free inactivity) | Open Supabase dashboard → restore/unpause project |
| Login works, email links broken | Auth URLs not set | Supabase → Authentication → URL Configuration (Section 8) |
| AI shows Demo badge | Gemini key not in Vercel | Add `AI_PROVIDER_API_KEY` in Vercel → redeploy |
| AI errors after key added | Quota finished or wrong model | Check Vercel logs; model must be `gemini-3.5-flash-lite` |
| College data missing | Unpublished or unverified | `/admin/colleges` check published flag; unverified is honest state |
| APK shows old page | WebView cache | Close/reopen app; site updates load automatically |
| User says data lost | Check first, panic later | Supabase Table Editor check row; RLS may hide other-user data correctly |

When stuck: screenshot the error, tell Muse exactly what you clicked. Do not delete tables or run unknown SQL.

---

## 10. Interview Preparation — 20 Questions

Short model answers. Understand, don't memorise word-by-word.

1. **What is NEXUS AI?** AI-powered student career platform for Indian college students: college research with sourced data, AI mentor, resume analyser, interview prep, roadmap, community, admin. Live on Vercel, code on GitHub, Android APK.
2. **Why Next.js?** One codebase for frontend + API routes, server rendering for speed/SEO, TypeScript, free Vercel hosting, industry standard.
3. **Why Supabase/PostgreSQL?** Managed Postgres with Auth, Storage, and Row Level Security. Free tier. SQL skills transfer everywhere. No vendor lock-in like proprietary databases.
4. **What is RLS and why?** Database-level rule per row: users access only own rows. Defence in depth — even if API code errs, database blocks. Tested with two users, cross-access blocked.
5. **How does auth work?** Supabase email/password, hashed passwords, session cookie verified server-side on every protected request. Role read from database, never trusted from browser.
6. **How do you stop a student becoming admin?** RLS policy forbids changing own role/status; admin APIs check role+active status server-side; forged headers ignored; audit log records actions.
7. **Publishable key in browser — safe?** Yes. It only identifies project. RLS guards data. Service-role key is the secret one; app doesn't use it.
8. **How is AI provider-independent?** Server AI service with adapter interface; OpenAI-compatible format; Gemini/Groq/Ollama by env change. Demo provider for zero-cost development.
9. **How do you control AI cost?** Per-user daily quotas, burst limits, input caps, usage metering table, demo mode default, graceful fallback.
10. **How do you prevent AI hallucinated college data?** College facts come from database with sources, never from AI. Guardrails forbid inventing fees/placements. Unverified shown honestly.
11. **Prompt injection protection?** User/profile text fenced as untrusted data outside system prompt, fence-escape stripped, output validated/sanitised, tested in audit.
12. **Resume upload security?** PDF magic-byte check, 5 MB, 30 pages, 10/day, private bucket, own-folder policies, 60-second signed URLs, text-only rendering.
13. **XSS/SQLi/CSRF defences?** HTML stripping + React escaping + CSP; parameterised queries; origin checks + SameSite cookies. All attack-tested Phase 11.
14. **How is it deployed?** GitHub repo → Vercel build → production domain with HTTPS; env vars in Vercel; Supabase Mumbai for low latency; APK is WebView wrapper of live site.
15. **How did you test?** Playwright E2E desktop/tablet/mobile, live API suites per phase, two-user RLS tests, security attack suite, production build checks. Reports in repo.
16. **Database design highlights?** Normalised tables, public/private profile split, source-attributed factual tables, foreign keys, indexes, migrations versioned 0001–0010.
17. **What are honest limitations?** Email confirmation/SMTP pending, AI demo until key added, college fees unverified, free-tier limits, no automated axe audit yet, APK debug-signed.
18. **How would you scale to 100k users?** Paid Supabase/Vercel tiers, connection pooling, caching college pages, CDN, background jobs for AI/resume, read replicas, monitoring, rate-limit store (Redis).
19. **Why no code execution in interviews?** Security and cost. AI review of answers only, UI states it. Judge sandbox is future work.
20. **What did you learn?** Stage-gate development, security-first design, honest data practices, deployment pipeline, and that documentation (audit/test reports) is part of engineering.

---

## 11. Your 4-Week Learning Roadmap

Study 1–2 hours daily. Practice inside your own codebase. Ask Muse to explain any file line by line.

### Week 1 — Web basics
- Topics: How internet works (browser, server, URL, HTTPS), HTML tags, CSS basics, JavaScript basics (variables, functions, arrays, objects).
- Practice: Open live site, right-click → Inspect. Find headings and buttons. Read `app/src/app/(marketing)` landing files with Muse.
- Goal: Explain frontend vs backend in your own words.

### Week 2 — React + Next.js + TypeScript
- Topics: Components, props, state, hooks (`useState`), App Router pages/layouts, API routes, TypeScript types.
- Practice: Read one small component fully. Trace `/colleges` page → API → database. Change a text locally with Muse and see result.
- Files in order: `README.md` → `app/src/app/layout.tsx` → landing page → `app/src/components/` → one API route in `app/src/app/api/`.

### Week 3 — SQL + PostgreSQL + Supabase
- Topics: Tables/rows/columns, `select`, `where`, `insert`, `update` (carefully), foreign keys, joins, RLS policies.
- Practice: In SQL Editor run only `select` queries: count users, list colleges, find your profile. Read migrations 0001→0004 slowly.
- Goal: Explain RLS locker analogy + read one policy aloud in plain English.

### Week 4 — Auth, APIs, Security, Deployment
- Topics: Sessions/cookies, REST APIs, validation, XSS/SQLi/CSRF, env vars/secrets, Git/GitHub basics, Vercel deployment, logs.
- Practice: Read SECURITY_AUDIT.md + DEPLOYMENT_REPORT.md. Do the 2 remaining setup steps (Supabase URLs, Gemini key). Make a small README change via Muse, push, watch Vercel deploy.
- Goal: Explain full click journey (Section 4) without looking. Then practise Section 10 questions aloud.

**After 4 weeks:** Re-read this guide. Mark what is now clear. Pick one feature and rebuild a mini version yourself (for example, a saved-colleges list) with Muse reviewing.

---

## 12. Glossary A–Z

- **API** — Door for programs to talk. Request in, response out.
- **APK** — Android app install file.
- **Audit log** — Permanent record of important actions.
- **Auth** — Login system (authentication + authorisation).
- **Backend** — Hidden server part: database, logic, security.
- **Bucket** — Storage folder in Supabase.
- **Build** — Converting code into optimised production files.
- **CDN** — Network of servers worldwide serving files fast.
- **Component** — Reusable screen piece in React.
- **Cookie** — Small ID card browser stores after login.
- **CSP** — Browser rule limiting what scripts can run. Anti-XSS shield.
- **Database** — Organised data storage.
- **Deploy** — Publish to live server.
- **Demo mode** — Labelled sample AI behaviour, zero cost.
- **Env var** — Setting/key stored outside code.
- **Foreign key** — Column pointing to another table's ID.
- **Framework** — Ready skeleton for building apps.
- **Frontend** — Visible part: pages and buttons.
- **Git** — Version history system for code.
- **Hash** — One-way scramble. Passwords stored hashed.
- **Hosting** — Renting always-ON computer for your app.
- **HTTPS** — Encrypted web connection. Lock icon.
- **Migration** — Numbered SQL file changing database structure.
- **Policy (RLS)** — Database rule for row access.
- **PostgreSQL** — Database software.
- **Prompt injection** — Tricking AI with malicious instructions in input.
- **Quota** — Daily usage limit.
- **Rate limit** — Max actions per time period.
- **Repository** — Project folder with history, usually on GitHub.
- **RLS** — Row Level Security. Locker rule per row.
- **Server** — Computer that serves your app to users.
- **Session** — Logged-in state proved by cookie.
- **Signed URL** — Temporary expiring download link.
- **SQL** — Language to query databases.
- **Supabase** — Backend service: Postgres + Auth + Storage.
- **Trigger** — Automatic database function on event.
- **TypeScript** — JavaScript with type safety.
- **UUID** — Long unique ID for rows/files.
- **Validation** — Checking input correctness before use.
- **Vercel** — Hosting company for Next.js apps.
- **WebView** — Browser window inside a mobile app.
- **XSS** — Script injection attack. We block it.

---

## Final Words

You built this by giving clear prompts, checking every phase, running SQL, creating accounts, and making design decisions. That is real product ownership.
Now learn the system step by step. One section, one flow, one table at a time.
When you can explain Section 4 (click journey) and Section 5.4 (RLS locker rule) in your own words, you truly own NEXUS AI.

**Next actions:**
1. Finish 2 setup steps (Supabase URLs + Gemini key in Vercel).
2. Start Week 1 learning.
3. Share the website link for users. Keep APK for Android sharing.
4. Before public launch: email confirmation + SMTP.

*Guide based on actual project files: README.md, DATABASE_SCHEMA.md, DEPLOYMENT_REPORT.md, SECURITY_AUDIT.md, migrations 0001–0010, app/package.json. No passwords or secret keys in this guide.*
