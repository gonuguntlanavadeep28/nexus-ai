/**
 * Career Roadmap (Phase 09) — deterministic, personalised generator.
 *
 * Why deterministic structured milestones (even with live AI)?
 * The milestones are persisted and tracked (status, progress, positions),
 * so they must be reliably shaped, deduplicated and paced to the student's
 * weekly hours. Free-form AI text cannot guarantee that. So:
 *  - Structured milestones ALWAYS come from this generator, personalised
 *    from the student's own profile (skills / interests / preferred roles /
 *    education), their experience level and weekly hours, and a skill-gap
 *    diff (role-expected skills minus profile skills).
 *  - When a live AI provider is configured, its narrative is used only as
 *    the roadmap *summary* (see POST /api/v1/roadmap). In demo mode the
 *    deterministic summary below is used and the roadmap is labelled demo.
 *
 * Honesty rules: no fabricated certificates, offers, placements, salaries
 * or eligibility claims. Role skill lists are generic expectations, not
 * facts about any specific employer. ROADMAP_DISCLAIMER ships with every
 * response and is rendered in the UI.
 *
 * Pure module (type-only import from lib/ai) — safe for client components
 * to import the shared types/constants; no secrets, no server code.
 */
import type { ProfileContext } from "@/lib/ai/types";

export const ROADMAP_DISCLAIMER =
  "This roadmap is guidance, not a guarantee. It does not promise any certificate, internship, job offer, salary or eligibility — those depend on the provider/employer and your own work. Role skill lists are generic expectations; always confirm requirements on the official course, college or company page before paying for or applying to anything.";

export const EXPERIENCE_LEVELS = ["student", "fresher", "experienced"] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const MILESTONE_STATUSES = ["not_started", "in_progress", "done"] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export interface RoadmapMilestoneDraft {
  position: number;
  phase: string;
  title: string;
  description: string;
  skills: string[];
  project_idea: string | null;
  effort_weeks: number;
  status: MilestoneStatus;
}

export interface GeneratedRoadmap {
  goal: string;
  targetRole: string;
  experienceLevel: ExperienceLevel;
  weeklyHours: number;
  summary: string;
  /** Role-expected skills the profile already shows. */
  matchedSkills: string[];
  /** Role-expected skills not on the profile — what the plan teaches. */
  gapSkills: string[];
  totalWeeks: number;
  milestones: RoadmapMilestoneDraft[];
}

/** API/UI shapes (camelCase view over the roadmaps row + snapshot). */
export interface RoadmapView {
  id: string;
  goal: string;
  status: "active" | "archived";
  targetRole: string | null;
  experienceLevel: ExperienceLevel | null;
  weeklyHours: number | null;
  summary: string | null;
  demo: boolean;
  provider: string | null;
  model: string | null;
  totalWeeks: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface MilestoneView {
  id: string;
  roadmapId: string;
  position: number;
  phase: string | null;
  title: string;
  description: string | null;
  skills: string[];
  projectIdea: string | null;
  effortWeeks: number | null;
  status: MilestoneStatus;
}

export interface RoadmapProgress {
  /** Weighted: done = 100%, in_progress = 50%, not_started = 0%. */
  percent: number;
  total: number;
  done: number;
  inProgress: number;
  notStarted: number;
}

export function computeProgress(statuses: readonly MilestoneStatus[]): RoadmapProgress {
  const total = statuses.length;
  const done = statuses.filter((s) => s === "done").length;
  const inProgress = statuses.filter((s) => s === "in_progress").length;
  const percent = total === 0 ? 0 : Math.round(((done + inProgress * 0.5) / total) * 100);
  return { percent, total, done, inProgress, notStarted: total - done - inProgress };
}

/**
 * Generic skill expectations per role family — suggestions for planning,
 * not facts about any employer (mirrors the Phase 07 demo mapping, widened).
 */
export function expectedSkillsForRole(role: string): string[] {
  const r = role.toLowerCase();
  if (/(data|machine learning|\bml\b|\bai\b|analyst|scientist)/.test(r))
    return ["Python", "SQL", "Statistics", "Pandas", "Machine Learning basics", "Data Visualisation", "Git", "Excel"];
  if (/(front|react|ui developer|web developer)/.test(r))
    return ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Git", "Responsive Design", "REST APIs"];
  if (/(full|stack)/.test(r))
    return ["JavaScript", "React", "Node.js", "SQL", "REST APIs", "Git", "Authentication basics", "Deployment basics"];
  if (/(back|api|server|node|java developer|spring)/.test(r))
    return ["Java or Node.js", "SQL", "REST APIs", "Data Structures", "Git", "Testing basics", "Authentication basics"];
  if (/(devops|cloud|sre|platform)/.test(r))
    return ["Linux", "Git", "Docker", "CI/CD basics", "One cloud platform", "Networking basics", "Shell scripting"];
  if (/(android|mobile|flutter|ios|kotlin)/.test(r))
    return ["Kotlin or Flutter", "REST APIs", "Git", "UI basics", "Local storage (SQLite/Room)", "App release basics"];
  if (/(cyber|security|soc|pentest)/.test(r))
    return ["Networking basics", "Linux", "Python", "Security fundamentals", "OWASP basics", "Git"];
  if (/(qa|test|quality)/.test(r))
    return ["Manual testing", "Test cases & bug reports", "SQL basics", "One automation tool", "Git", "API testing basics"];
  if (/(ui\/ux|ux|product design|designer)/.test(r))
    return ["Design fundamentals", "Figma", "Wireframing", "Prototyping", "User research basics", "Design systems basics"];
  if (/(product manager|\bpm\b)/.test(r))
    return ["Product thinking", "User research basics", "SQL basics", "Roadmapping", "Metrics & analytics basics", "Communication"];
  return ["One programming language in depth", "Data Structures & Algorithms", "SQL", "Git", "Problem solving", "Communication"];
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9+#. ]/g, " ").replace(/\s+/g, " ").trim();
}

/** Loose match: "React.js" ~ "React", "Java" !~ "JavaScript" (word-boundary aware). */
function skillMatches(expected: string, have: string[]): boolean {
  const e = norm(expected);
  const eHead = e.split(" ")[0] ?? e;
  return have.some((raw) => {
    const h = norm(raw);
    if (!h) return false;
    if (h === e || h === eHead) return true;
    // "java or node.js" style expectations: any alternative counts.
    if (e.includes(" or ")) return e.split(" or ").some((alt) => h === alt.trim() || h.startsWith(`${alt.trim()} `));
    return h.startsWith(`${eHead} `) || e.startsWith(`${h} `);
  });
}

export function skillGap(profileSkills: string[], targetRole: string) {
  const expected = expectedSkillsForRole(targetRole);
  const matched = expected.filter((s) => skillMatches(s, profileSkills));
  const gap = expected.filter((s) => !matched.includes(s));
  return { expected, matched, gap };
}

const PHASES = {
  foundations: "Phase 1 · Foundations",
  build: "Phase 2 · Build the skills",
  prove: "Phase 3 · Prove it with projects",
  launch: "Phase 4 · Get interview-ready",
} as const;

interface DraftSeed {
  phase: string;
  title: string;
  intro: string;
  weeklyTasks: string[];
  skills: string[];
  projectIdea: string | null;
  /** Rough focused hours; converted to weeks using weeklyHours pacing. */
  baseHours: number;
}

function chunk<T>(items: T[], maxChunks: number): T[][] {
  if (!items.length) return [];
  const size = Math.ceil(items.length / maxChunks);
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export interface GenerateRoadmapInput {
  profile: ProfileContext;
  goal?: string;
  targetRole?: string;
  experienceLevel: ExperienceLevel;
  weeklyHours: number;
}

export function generateRoadmap(input: GenerateRoadmapInput): GeneratedRoadmap {
  const { profile, experienceLevel } = input;
  const weeklyHours = Math.min(60, Math.max(1, Math.round(input.weeklyHours) || 8));
  const targetRole =
    input.targetRole?.trim() || profile.preferredRoles[0]?.trim() || "Software Developer";
  const goal =
    input.goal?.trim() ||
    profile.careerGoal?.trim() ||
    `Become a ${targetRole}`;
  const { matched, gap } = skillGap(profile.skills, targetRole);
  const interest = profile.interests[0]?.trim() || "campus life";
  const strongest = profile.skills[0]?.trim();
  const education = [profile.degree, profile.branch].filter(Boolean).join(" · ");
  const levelWord =
    experienceLevel === "student"
      ? "as a student"
      : experienceLevel === "fresher"
        ? "as a fresher"
        : "with your existing experience";

  const seeds: DraftSeed[] = [];

  // 1 — Foundations (lighter for experienced / mostly-matched profiles).
  seeds.push({
    phase: PHASES.foundations,
    title:
      experienceLevel === "experienced"
        ? `Sharpen your ${targetRole} foundations`
        : `Set your ${targetRole} foundations`,
    intro:
      `You are planning ${levelWord}${education ? ` (${education}${profile.graduationYear ? `, graduating ${profile.graduationYear}` : ""})` : ""} at about ${weeklyHours} hours/week.` +
      (matched.length
        ? ` Your profile already shows ${matched.join(", ")} — this plan builds on that instead of repeating it.`
        : ` Your profile does not list the core ${targetRole} skills yet, so the plan starts from the ground up.`) +
      (gap.length ? ` Main gaps to close: ${gap.join(", ")}.` : ` No major gaps against the generic ${targetRole} list — the plan goes deeper instead.`),
    weeklyTasks: [
      `Write your goal in one line ("${goal}") and list what "done" looks like for each milestone below.`,
      `Set up your workspace: editor, Git, and a notes/error log you will update every week.`,
      strongest
        ? `Revise your strongest skill (${strongest}) with one small exercise so it stays warm while you learn new things.`
        : `Pick one beginner-friendly resource for your first gap skill and finish its first module — do not collect five courses.`,
      `Block your ${weeklyHours} weekly hours into fixed calendar slots (for example ${Math.max(2, Math.round(weeklyHours / 3))} sessions) and protect them.`,
    ],
    skills: matched.slice(0, 3),
    projectIdea: null,
    baseHours: experienceLevel === "experienced" ? weeklyHours : weeklyHours * 2,
  });

  // 2.. — Skill-gap milestones (or depth milestones when there is no gap).
  const gapChunks = chunk(gap, 4);
  if (gapChunks.length) {
    gapChunks.forEach((skills, i) => {
      seeds.push({
        phase: PHASES.build,
        title: `Learn ${skills.join(" + ")}`,
        intro: `Gap ${i + 1} of ${gapChunks.length} for ${targetRole}: ${skills.join(", ")}. Learn by building small things, not only by watching — finish each week with something you can show or explain.`,
        weeklyTasks: [
          `Core concepts of ${skills[0]}: follow one structured resource and take notes in your own words.`,
          skills[1]
            ? `Add ${skills[1]}: connect it to ${skills[0]} in one tiny exercise end to end.`
            : `Practise ${skills[0]} with 8–10 small problems/exercises; log every mistake in your error log.`,
          `Build a mini-project using ${skills.join(" and ")} around ${interest}; keep it small enough to finish this week.`,
          `Revise with active recall, then write a short summary of ${skills.join(" + ")} as if explaining it in an interview.`,
          `Stretch: add one feature you have never built before, and note what broke and how you fixed it.`,
        ],
        skills,
        projectIdea: `Mini-project: a small ${interest}-themed tool built with ${skills.join(" + ")} (finishable in a week, demo-able in 2 minutes).`,
        baseHours: weeklyHours * (experienceLevel === "student" ? 3 : 2.5),
      });
    });
  } else {
    const depth = matched.slice(0, 4);
    chunk(depth.length ? depth : [targetRole], 2).forEach((skills) => {
      seeds.push({
        phase: PHASES.build,
        title: `Go deeper: ${skills.join(" + ")}`,
        intro: `You already list ${skills.join(", ")} — now reach interview depth: internals, trade-offs, and explaining your choices out loud.`,
        weeklyTasks: [
          `Study the internals and common pitfalls of ${skills[0]}; write down 10 questions an interviewer could ask.`,
          `Rebuild something you already made with ${skills.join(" + ")}, this time with tests and clean structure.`,
          `Teach it: write a short post or record a 5-minute walkthrough of one concept.`,
        ],
        skills,
        projectIdea: null,
        baseHours: weeklyHours * 2,
      });
    });
  }

  // Practice / problem solving.
  seeds.push({
    phase: PHASES.build,
    title: "Problem-solving practice rhythm",
    intro:
      experienceLevel === "experienced"
        ? "Keep problem-solving sharp alongside depth work — consistency beats cramming before interviews."
        : "A steady practice rhythm now makes placement/interview season far less stressful later.",
    weeklyTasks: [
      `Solve 6–8 problems at your current level; write the approach before the code.`,
      `Re-solve last week's hardest problem from memory, then compare approaches.`,
      `One timed session: simulate interview conditions and narrate your thinking out loud.`,
      `Review your error log and drill your two most repeated mistake patterns.`,
    ],
    skills: ["Problem solving", "Data Structures & Algorithms"].filter(
      (s) => !matched.includes(s),
    ),
    projectIdea: null,
    baseHours: weeklyHours * 2,
  });

  // Projects — guided, then capstone.
  seeds.push({
    phase: PHASES.prove,
    title: `Guided project: ${interest} app`,
    intro: `Build one complete, deployed project themed on ${interest} using ${[...matched, ...gap].slice(0, 3).join(", ") || "your new skills"}. Finished and explainable beats ambitious and abandoned.`,
    weeklyTasks: [
      `Scope it on one page: features, data model, and what you will deliberately NOT build.`,
      `Build the core flow end to end (create/read/update/delete or the main user journey).`,
      `Add polish: empty/loading/error states, validation, and a clean README with screenshots.`,
      `Deploy it (any free tier you choose) and write what broke and how you fixed it.`,
    ],
    skills: [...matched, ...gap].slice(0, 4),
    projectIdea: `A deployed ${interest} app for ${targetRole} portfolios: real data, auth if relevant, search/filter, and one chart or smart feature.`,
    baseHours: weeklyHours * 3,
  });
  seeds.push({
    phase: PHASES.prove,
    title:
      experienceLevel === "experienced"
        ? "Capstone: depth & design showcase"
        : "Capstone project + portfolio proof",
    intro:
      experienceLevel === "student"
        ? "A second, stronger project is your internship/placement proof. Reuse skills from the guided project at a higher standard."
        : "A capstone that shows judgement — trade-offs, testing, and documentation — not just more features.",
    weeklyTasks: [
      `Pick a problem tied to ${interest} or your college/community; validate it with 3 real users or classmates.`,
      `Design first: architecture sketch, data model, and the riskiest part prototyped early.`,
      `Build in weekly slices; keep a changelog and commit small, readable changes.`,
      `Harden it: tests for the core flow, error handling, and a 2-minute demo video.`,
      `Write the case study: problem, choices, trade-offs, results, what you would do next.`,
    ],
    skills: [...gap, ...matched].slice(0, 4),
    projectIdea: `Capstone: solve one real ${interest} problem end to end for a ${targetRole} portfolio, with tests, deployment and a written case study.`,
    baseHours: weeklyHours * 4,
  });

  // Proof / profile.
  seeds.push({
    phase: PHASES.launch,
    title: "Resume, profile & proof pack",
    intro:
      "Turn the work above into evidence: only claim skills you can explain and demonstrate. No invented certificates, roles or numbers.",
    weeklyTasks: [
      `Rewrite your resume around projects: problem, your contribution, tech used, honest outcome.`,
      `Update your NEXUS profile skills to match what you can now demonstrate (${[...matched, ...gap].slice(0, 5).join(", ") || "your new skills"}).`,
      `Polish GitHub/portfolio: pinned projects, READMEs, live links that actually open.`,
      `Ask one senior/mentor to review; fix the top 3 issues they raise.`,
    ],
    skills: ["Communication"],
    projectIdea: null,
    baseHours: weeklyHours * 1.5,
  });

  // Interview readiness.
  seeds.push({
    phase: PHASES.launch,
    title: `Interview readiness for ${targetRole}`,
    intro:
      experienceLevel === "student"
        ? "Prepare for internship/placement interviews while the projects are fresh in your mind."
        : "Structured interview prep across technical, project-deep-dive and HR rounds.",
    weeklyTasks: [
      `Prepare 2-minute walkthroughs of both projects: problem, choices, trade-offs, lessons.`,
      `Drill the 20 most common ${targetRole} concepts from your gap list; answer out loud, timed.`,
      `One mock interview (peer, mentor or NEXUS interview practice); log every weak answer.`,
      `Prepare honest HR answers: why this role, your strengths with examples, what you are still learning.`,
    ],
    skills: gap.slice(0, 3),
    projectIdea: null,
    baseHours: weeklyHours * 2,
  });

  // Launch / next steps.
  seeds.push({
    phase: PHASES.launch,
    title:
      experienceLevel === "student"
        ? "Apply, network & keep the rhythm"
        : experienceLevel === "fresher"
          ? "Applications & networking sprint"
          : "Specialise & grow visibility",
    intro:
      experienceLevel === "experienced"
        ? "Pick one specialisation direction from your capstone work and build visible depth in it."
        : "Start applying before you feel 100% ready — applications are feedback. Track everything; never pay anyone who promises a guaranteed job or certificate.",
    weeklyTasks:
      experienceLevel === "experienced"
        ? [
            `Choose your specialisation angle within ${targetRole} based on capstone strengths and interests (${interest}).`,
            `Publish one deep write-up or talk outline from your capstone case study.`,
            `Identify 5 teams/roles that fit; tailor your proof pack to each one's stated requirements.`,
            `Plan the next quarter: one depth topic, one visibility habit, one mentoring/community contribution.`,
          ]
        : [
            `Build a target list (companies/roles that genuinely fit ${targetRole}) and check each official posting's real requirements.`,
            `Apply to a first batch with tailored resumes; track status and feedback in a simple sheet.`,
            `Reach out to 3–5 alumni/seniors for advice (not job begging): one specific question each.`,
            `Weekly review: what replies/feedback came in, which skill to strengthen next, adjust the plan.`,
          ],
    skills: ["Communication"],
    projectIdea: null,
    baseHours: weeklyHours * 2,
  });

  // Pace into weeks, assign global Week N tasks, clamp to 8–12 milestones.
  let weekCursor = 1;
  const milestones: RoadmapMilestoneDraft[] = seeds.slice(0, 12).map((seed, i) => {
    const weeks = Math.min(5, Math.max(1, Math.round(seed.baseHours / weeklyHours)));
    const tasks = Array.from({ length: weeks }, (_, w) => {
      const task = seed.weeklyTasks[w % seed.weeklyTasks.length]!;
      return `Week ${weekCursor + w}: ${task}`;
    });
    weekCursor += weeks;
    return {
      position: i + 1,
      phase: seed.phase,
      title: seed.title,
      description: [seed.intro, ...tasks].join("\n"),
      skills: [...new Set(seed.skills)].slice(0, 6),
      project_idea: seed.projectIdea,
      effort_weeks: weeks,
      status: "not_started" as const,
    };
  });
  const totalWeeks = milestones.reduce((sum, m) => sum + m.effort_weeks, 0);

  const summary = [
    `Roadmap for ${profile.name?.trim().split(/\s+/)[0] || "you"}: ${goal} (${targetRole}, ${levelWord}).`,
    `Paced at about ${weeklyHours} hours/week, this plan runs roughly ${totalWeeks} weeks across ${milestones.length} milestones in 4 phases — foundations, skill-building, projects, and interview readiness.`,
    matched.length
      ? `It builds on skills already on your profile (${matched.join(", ")})`
      : `It starts from the foundations, since your profile does not list the core ${targetRole} skills yet`,
    gap.length
      ? ` and focuses learning time on your gaps: ${gap.join(", ")}.`
      : ` and goes deeper on what you already know.`,
    profile.interests.length
      ? ` Projects are themed around your interest in ${interest} so the proof work stays motivating.`
      : "",
    ` Mark milestones in progress/done as you go — progress is weighted (in progress counts half).`,
  ].join("");

  return {
    goal,
    targetRole,
    experienceLevel,
    weeklyHours,
    summary,
    matchedSkills: matched,
    gapSkills: gap,
    totalWeeks,
    milestones,
  };
}
