/**
 * DemoProvider — deterministic, clearly-labelled sample responses.
 *
 * Used whenever no live provider is configured (the default: zero cost, no
 * paid calls). Every response starts with a demo label, is personalised
 * from the student's own profile context + their input, follows the same
 * structured-markdown shape the live prompts ask for, and is NEVER
 * presented as real AI output. Same input + same profile => same output.
 */
import type {
  AiCompletionRequest,
  AiCompletionResult,
  AiFeature,
  AiProvider,
  ProfileContext,
} from "./types";

export const DEMO_LABEL =
  "> **Demo mode** — this is a sample response generated locally from your profile, not live AI. Connect a provider (docs/AI_SETUP.md) for real AI answers.";

function firstName(profile: ProfileContext): string {
  return profile.name?.trim().split(/\s+/)[0] || "there";
}

function clip(text: string | undefined, max = 140): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function listOr(items: string[], fallback: string): string {
  return items.length ? items.join(", ") : fallback;
}

function factsBlock(profile: ProfileContext): string {
  const rows: string[] = [];
  if (profile.branch || profile.degree)
    rows.push(`- **Studying:** ${[profile.degree, profile.branch].filter(Boolean).join(" · ")}`);
  if (profile.college) rows.push(`- **College:** ${profile.college}${profile.state ? `, ${profile.state}` : ""}`);
  if (profile.graduationYear) rows.push(`- **Graduation year:** ${profile.graduationYear}`);
  if (profile.skills.length) rows.push(`- **Skills on your profile:** ${profile.skills.join(", ")}`);
  if (profile.preferredRoles.length)
    rows.push(`- **Preferred roles:** ${profile.preferredRoles.join(", ")}`);
  if (profile.careerGoal) rows.push(`- **Career goal:** ${profile.careerGoal}`);
  if (profile.weeklyHours) rows.push(`- **Time available:** about ${profile.weeklyHours} hours/week`);
  if (!rows.length) rows.push("- Your profile is still sparse — completing it makes guidance sharper.");
  return `## Facts from your profile\n${rows.join("\n")}`;
}

const UNCERTAINTY =
  "## A note on certainty\nThis is guidance, not a guarantee. College statistics, fees, admissions and placement figures change every year and are **not** stated here because they must come from verified, dated sources — always confirm on the official college or company page before deciding.";

function targetRole(request: AiCompletionRequest): string {
  return (
    request.input.targetRole?.trim() ||
    request.profile.preferredRoles[0] ||
    "software developer"
  );
}

/** Generic skill expectations per role family — suggestions, not facts. */
function expectedSkills(role: string): string[] {
  const r = role.toLowerCase();
  if (/(data|machine learning|ml|ai|analyst)/.test(r))
    return ["Python", "SQL", "Statistics", "Pandas", "Machine Learning basics", "Data Visualisation", "Git"];
  if (/(front|react|ui|web)/.test(r))
    return ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Git", "Responsive Design"];
  if (/(back|api|server|node|java developer)/.test(r))
    return ["Java or Node.js", "SQL", "REST APIs", "Data Structures", "Git", "Testing basics"];
  if (/(full|stack)/.test(r))
    return ["JavaScript", "React", "Node.js", "SQL", "REST APIs", "Git", "Deployment basics"];
  if (/(devops|cloud)/.test(r))
    return ["Linux", "Git", "Docker", "CI/CD basics", "One cloud platform", "Networking basics"];
  if (/(android|mobile|flutter)/.test(r))
    return ["Kotlin or Flutter", "REST APIs", "Git", "UI basics", "SQLite/Room", "Play Store release basics"];
  return ["One programming language in depth", "Data Structures & Algorithms", "SQL", "Git", "Problem solving", "Communication"];
}

function skillGapLines(profile: ProfileContext, role: string, override?: string[]) {
  const have = (override?.length ? override : profile.skills).map((s) => s.toLowerCase());
  const expected = expectedSkills(role);
  const matched = expected.filter((s) =>
    have.some((h) => s.toLowerCase().includes(h) || h.includes(s.toLowerCase().split(" ")[0] ?? "")),
  );
  const missing = expected.filter((s) => !matched.includes(s));
  return { expected, matched, missing };
}

function chatResponse(request: AiCompletionRequest): string {
  const { profile, input, feature } = request;
  const name = firstName(profile);
  const question = clip(input.message, 220);
  const skill = profile.skills[0] ?? "your strongest subject";
  const role = targetRole(request);
  const hours = profile.weeklyHours ?? 6;

  const openers: Record<string, string> = {
    mentor: `Hi ${name} — let's work on this step by step. You asked: "${question || "for career guidance"}"`,
    study: `Hi ${name} — let's turn this into a study plan you can actually follow. You asked: "${question || "how to study better"}"`,
    programming: `Hi ${name} — let's break this programming problem down. You asked: "${question || "for coding help"}"`,
    aiml: `Hi ${name} — let's map this AI/ML question to what you already know. You asked: "${question || "about AI/ML"}"`,
  };

  const focus: Record<string, string[]> = {
    mentor: [
      `Anchor on your goal${profile.careerGoal ? ` — "${clip(profile.careerGoal, 100)}"` : ` of becoming a ${role}`}. Every weekly choice should visibly move you toward it.`,
      `Build proof, not just knowledge: one small project using **${skill}** that you can show, explain and put on your resume.`,
      `Split your ~${hours} hours/week roughly 60% building, 25% structured learning, 15% revision and interview practice.`,
    ],
    study: [
      "Use active recall: after each topic, close the book and write what you remember, then check the gaps.",
      `Study in focused blocks (for example 50 minutes on, 10 off) and protect a weekly revision slot inside your ~${hours} hours.`,
      "Keep a one-page error log per subject — the mistakes you repeat are the highest-value revision material.",
    ],
    programming: [
      "Restate the problem in your own words and write the smallest example input/output before coding.",
      `Solve it first in **${skill}** the straightforward way, then optimise only after it works and you can explain the time/space trade-off.`,
      "Test edge cases deliberately: empty input, one element, duplicates, and the largest size you expect.",
    ],
    aiml: [
      `Start from data, not models: what data would you need, how would you clean it, and how would you know the model is wrong? Your **${skill}** base is the right launchpad.`,
      "Learn in this order: Python + NumPy/Pandas, statistics intuition, classic ML (regression, trees), then one deep-learning framework.",
      "Ship one end-to-end mini project (data → model → simple demo) before collecting more courses.",
    ],
  };

  return [
    DEMO_LABEL,
    "",
    openers[feature] ?? openers.mentor,
    "",
    factsBlock(profile),
    "",
    "## Suggestions",
    ...(focus[feature] ?? focus.mentor ?? []).map((line, i) => `${i + 1}. ${line}`),
    "",
    "## Your next 7 days",
    `- **Day 1–2:** Pick the single smallest next step from above and time-box it.`,
    `- **Day 3–5:** Build or practise it; note every blocker in writing.`,
    `- **Day 6–7:** Review, write a short summary of what you learned, and plan the following week.`,
    "",
    UNCERTAINTY,
  ].join("\n");
}

function projectsResponse(request: AiCompletionRequest): string {
  const { profile, input } = request;
  const role = targetRole(request);
  const topic = clip(input.topic || profile.interests[0] || "campus life", 80);
  const difficulty = input.difficulty ?? "intermediate";
  const count = Math.min(Math.max(input.count ?? 3, 1), 6);
  const skills = profile.skills.length ? profile.skills : ["Python", "JavaScript"];
  const ideas = [
    {
      title: `${topic} tracker with real data`,
      body: `Build a small app around **${topic}** using ${skills[0]}: add/edit/list records, search, and one chart. It proves CRUD, state handling and UI polish — core ${role} signals.`,
    },
    {
      title: `Study-group planner for ${profile.branch ?? "your branch"}`,
      body: `A planner where students create study sessions, RSVP, and get reminders. Uses ${listOr(skills.slice(0, 2), "your stack")} plus authentication and a real database.`,
    },
    {
      title: `Resume-ready API + dashboard`,
      body: `Design a clean REST API (auth, validation, pagination) with a dashboard front end. Document it like a real product: README, setup steps, screenshots.`,
    },
    {
      title: `Data story: analyse a public dataset`,
      body: `Pick a public dataset related to ${topic}, clean it, and publish 3 honest findings with charts. State limitations clearly — interviewers love that.`,
    },
    {
      title: `Automation that saves your hostel/class time`,
      body: `Automate one repetitive task (timetable alerts, attendance summary, file organiser) and measure the time saved. Small, finished and explainable beats big and abandoned.`,
    },
    {
      title: `Interview-prep question bank`,
      body: `A searchable question bank for ${role} topics with difficulty tags and spaced repetition. You build the tool and use it daily.`,
    },
  ].slice(0, count);

  return [
    DEMO_LABEL,
    "",
    `Project ideas for ${firstName(profile)} — target role **${role}**, difficulty **${difficulty}**, theme **${topic}**.`,
    "",
    factsBlock(profile),
    "",
    "## Suggestions",
    ...ideas.flatMap((idea, i) => [
      `### ${i + 1}. ${idea.title}`,
      idea.body,
      `- **Stretch goal:** add tests and a 2-minute demo video.`,
      "",
    ]),
    "## How to choose",
    "Pick the one you can finish in 2–3 weeks at your weekly pace, deploy it, and write about what broke and how you fixed it.",
    "",
    UNCERTAINTY,
  ].join("\n");
}

function interviewQuestionsResponse(request: AiCompletionRequest): string {
  const { profile, input } = request;
  const role = targetRole(request);
  const topic = clip(input.topic || profile.skills[0] || "core programming", 80);
  const difficulty = input.difficulty ?? "intermediate";
  const count = Math.min(Math.max(input.count ?? 5, 1), 10);
  const bank = [
    `Explain the core idea of **${topic}** to a first-year student, then give one real example from your projects.`,
    `What are the most common mistakes beginners make in ${topic}, and how do you avoid them?`,
    `Walk me through how you would debug a ${topic} problem you have never seen before.`,
    `Compare two approaches in ${topic}: when is each one the better choice, and what trade-off decides it?`,
    `Tell me about a project where you used ${topic}. What was your exact contribution and what would you redo?`,
    `How does ${topic} connect to the day-to-day work of a ${role}?`,
    `What is one recent thing you learned in ${topic}, and how did you verify you understood it?`,
    `Design a small feature using ${topic}: inputs, outputs, edge cases, and how you would test it.`,
    `Explain a time your ${topic} code was slow or wrong. How did you measure and fix it?`,
    `If you had one week to get better at ${topic}, what exactly would you practise each day?`,
  ].slice(0, count);

  return [
    DEMO_LABEL,
    "",
    `Practice questions for **${role}** · topic **${topic}** · level **${difficulty}**. Answer out loud, 2–3 minutes each, then use Interview Evaluate for feedback.`,
    "",
    "## Questions",
    ...bank.map((q, i) => `${i + 1}. ${q}`),
    "",
    "## How to practise",
    "- Use the STAR shape for project questions: Situation, Task, Action, Result.",
    "- End every answer with what you learned — it signals growth, which interviewers weigh heavily for freshers.",
    "",
    UNCERTAINTY,
  ].join("\n");
}

function interviewEvaluateResponse(request: AiCompletionRequest): string {
  const { input } = request;
  const question = clip(input.question, 300);
  const answer = (input.answer ?? "").trim();
  const words = answer ? answer.split(/\s+/).length : 0;
  const hasExample = /(project|built|example|when i|internship|hackathon)/i.test(answer);
  const hasNumbers = /\d/.test(answer);
  const hasStructure = /(first|then|finally|because|result|learned)/i.test(answer);
  const strengths: string[] = [];
  const gaps: string[] = [];
  if (words >= 80) strengths.push("Substantial answer length — you gave the interviewer material to work with.");
  else gaps.push("Answer is short; aim for roughly 120–200 spoken words (about 1–2 minutes).");
  if (hasExample) strengths.push("You grounded the answer in a concrete example or project.");
  else gaps.push("Add one concrete example (project, class work, hackathon) — abstract answers score lower.");
  if (hasNumbers) strengths.push("You used numbers, which makes impact believable.");
  else gaps.push("Add a measurable detail where honest (users, time saved, accuracy, marks) — never invent one.");
  if (hasStructure) strengths.push("Clear structure with signposting words.");
  else gaps.push("Signpost your structure: situation → what you did → result → what you learned.");
  if (!strengths.length) strengths.push("You attempted the question directly — keep that, and add evidence.");

  return [
    DEMO_LABEL,
    "",
    `Feedback for ${firstName(request.profile)} (target role: **${targetRole(request)}**) on your answer to: "${question}"`,
    "",
    "## Facts from your answer",
    `- **Length:** about ${words} words`,
    `- **Concrete example:** ${hasExample ? "present" : "not detected"}`,
    `- **Numbers/metrics:** ${hasNumbers ? "present" : "not detected"}`,
    `- **Structure signposts:** ${hasStructure ? "present" : "not detected"}`,
    "",
    "## What worked",
    ...strengths.map((s) => `- ${s}`),
    "",
    "## Suggestions to improve",
    ...gaps.map((g) => `- ${g}`),
    "- Practise the improved version out loud twice; record the second attempt and listen for filler words.",
    "",
    UNCERTAINTY,
  ].join("\n");
}

function resumeResponse(request: AiCompletionRequest): string {
  const { profile, input } = request;
  const role = targetRole(request);
  const text = input.resumeText ?? "";
  const lower = text.toLowerCase();
  const sections = ["education", "skills", "projects", "experience", "achievements"].map(
    (name) => ({ name, present: lower.includes(name) }),
  );
  const bullets = (text.match(/^\s*[-•*]/gm) ?? []).length;
  const numbers = (text.match(/\d+%|\d+\+|\b\d{2,}\b/g) ?? []).length;
  const actionVerbs = ["built", "developed", "designed", "led", "improved", "automated", "created", "implemented"].filter(
    (verb) => lower.includes(verb),
  );
  const missing = sections.filter((s) => !s.present).map((s) => s.name);

  return [
    DEMO_LABEL,
    "",
    `Resume feedback for ${firstName(profile)} targeting **${role}**. This sample checks structure signals in the text you pasted — it does not judge design or verify claims.`,
    "",
    "## Facts from the pasted text",
    `- **Length:** about ${text.trim() ? text.trim().split(/\s+/).length : 0} words`,
    `- **Sections detected:** ${sections.filter((s) => s.present).map((s) => s.name).join(", ") || "none clearly labelled"}`,
    `- **Bullet points:** ${bullets}`,
    `- **Quantified details:** ${numbers}`,
    `- **Action verbs found:** ${actionVerbs.join(", ") || "few — strengthen bullet openings"}`,
    "",
    "## Suggestions",
    ...(missing.length
      ? [`- Add or clearly label these sections: **${missing.join(", ")}**. Recruiters scan for them in seconds.`]
      : ["- All core sections are present — now sharpen the content inside them."]),
    `- Mirror the language of **${role}** job posts for skills you genuinely have (${listOr(profile.skills.slice(0, 4), "your profile skills")}); never list a skill you cannot explain in an interview.`,
    "- Rewrite each project bullet as: action verb + what you built + tools + honest measurable result.",
    "- Keep it to one page as a student/fresher; remove school-level detail once college projects exist.",
    "- Proofread names, dates and links — a broken GitHub/LinkedIn link quietly costs interviews.",
    "",
    UNCERTAINTY,
  ].join("\n");
}

function skillGapResponse(request: AiCompletionRequest): string {
  const { profile, input } = request;
  const role = targetRole(request);
  const { matched, missing } = skillGapLines(profile, role, input.skills);
  const hours = profile.weeklyHours ?? 6;
  return [
    DEMO_LABEL,
    "",
    `Skill-gap sample for **${role}**, based on the skills ${input.skills?.length ? "you entered" : "on your profile"}.`,
    "",
    factsBlock(profile),
    "",
    "## Already in place",
    ...(matched.length ? matched.map((s) => `- ${s}`) : ["- No direct matches yet — that is a starting point, not a verdict."]),
    "",
    "## Gaps to close, in priority order",
    ...(missing.length
      ? missing.map((s, i) => `${i + 1}. **${s}** — learn the basics, then prove it in a small project.`)
      : ["- No major gaps against this sample list; deepen what you have with harder projects."]),
    "",
    "## Suggestions",
    `- At ~${hours} hours/week, take **one** gap at a time: 2 weeks learning + 1 week building proof.`,
    "- Update your profile skills only after you can explain and demonstrate each one.",
    "",
    UNCERTAINTY,
  ].join("\n");
}

function roadmapResponse(request: AiCompletionRequest): string {
  const { profile, input } = request;
  const goal = clip(input.goal || profile.careerGoal || `Become a ${targetRole(request)}`, 140);
  const role = targetRole(request);
  const hours = input.weeklyHours ?? profile.weeklyHours ?? 6;
  const { missing } = skillGapLines(profile, role);
  const firstGap = missing[0] ?? "deeper project work";
  const secondGap = missing[1] ?? "interview practice";

  return [
    DEMO_LABEL,
    "",
    `Roadmap sample for ${firstName(profile)}: **${goal}** at about **${hours} hours/week**.`,
    "",
    factsBlock(profile),
    "",
    "## Phase 1 — Foundations (weeks 1–4)",
    `- Close the first gap: **${firstGap}**. Daily short practice beats weekend marathons.`,
    `- Keep ${listOr(profile.skills.slice(0, 2), "your current skills")} warm with one small build.`,
    "",
    "## Phase 2 — Proof (weeks 5–10)",
    `- Learn **${secondGap}** and ship one portfolio project that uses it end to end.`,
    "- Write a short public summary of the project: problem, approach, what broke, result.",
    "",
    "## Phase 3 — Interview readiness (weeks 11–16)",
    `- Weekly mock practice for **${role}**: technical questions, one HR story set, resume walkthrough.`,
    "- Apply the resume feedback loop: tailor, apply, track, improve — in that order, every week.",
    "",
    "## Weekly rhythm",
    `- **${Math.max(1, Math.round(hours * 0.6))}h** building · **${Math.max(1, Math.round(hours * 0.25))}h** structured learning · **${Math.max(1, Math.round(hours * 0.15))}h** revision/interview practice (approx.).`,
    "",
    UNCERTAINTY,
  ].join("\n");
}

const BUILDERS: Record<AiFeature, (request: AiCompletionRequest) => string> = {
  mentor: chatResponse,
  study: chatResponse,
  programming: chatResponse,
  aiml: chatResponse,
  projects: projectsResponse,
  "interview-questions": interviewQuestionsResponse,
  "interview-evaluate": interviewEvaluateResponse,
  "resume-feedback": resumeResponse,
  "skill-gap": skillGapResponse,
  roadmap: roadmapResponse,
};

export class DemoProvider implements AiProvider {
  readonly name = "demo";
  readonly model = "demo-sample-v1";
  readonly demo = true;

  async complete(request: AiCompletionRequest): Promise<AiCompletionResult> {
    const started = Date.now();
    const content = BUILDERS[request.feature](request);
    return {
      content,
      provider: this.name,
      model: this.model,
      demo: true,
      promptTokens: null,
      completionTokens: null,
      latencyMs: Date.now() - started,
    };
  }
}

/** Deterministic follow-up chips per chat mode (UI + API share these). */
export function followUpsFor(feature: AiFeature): string[] {
  switch (feature) {
    case "study":
      return [
        "Make me a 7-day revision plan",
        "How do I stop forgetting what I study?",
        "Plan my exam-week timetable",
      ];
    case "programming":
      return [
        "Give me a practice problem at my level",
        "How should I learn data structures?",
        "Review my approach to debugging",
      ];
    case "aiml":
      return [
        "What should I learn first for ML?",
        "Suggest a beginner ML project",
        "Maths needed for machine learning?",
      ];
    default:
      return [
        "What should I focus on this month?",
        "Which project should I build next?",
        "How do I prepare for placements?",
      ];
  }
}
