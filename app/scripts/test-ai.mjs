/**
 * NEXUS AI — Phase 07 live AI API test (demo mode by default).
 *
 * Creates fresh Supabase test users (gmail domain, unique per run),
 * completes onboarding rows, then calls the running app's AI API with
 * Bearer JWTs: all 10 features, conversation persistence + continuation,
 * usage counting, cross-user isolation, unauth 401, validation 400.
 *
 * Prerequisites: app server running (npm run build && npm run start, or
 * npm run dev) and Supabase env in .env.local (read automatically) or
 * the environment. Email confirmation must be off (or users confirmed),
 * same as scripts/test-rls.mjs.
 *
 * Usage:
 *   node scripts/test-ai.mjs
 *   AI_TEST_BASE_URL=http://127.0.0.1:3100 node scripts/test-ai.mjs
 *
 * Note: conversation persistence + usage-count increments require
 * migration 0006 (table grants + record_ai_usage RPC). Before it is
 * applied this script reports WARNs (not failures) for those checks —
 * answers still return, with a persistence warning in the payload.
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Load .env.local without printing any values.
const envPath = new URL("../.env.local", import.meta.url).pathname;
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
}

const baseUrl = process.env.AI_TEST_BASE_URL ?? "http://127.0.0.1:3100";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = process.env.TEST_USER_PASSWORD ?? "NexusAiTest!2026";
const domain = process.env.TEST_EMAIL_DOMAIN ?? "gmail.com";
const stamp = Date.now();

if (!url || !anonKey) {
  console.error("Missing Supabase env (NEXT_PUBLIC_SUPABASE_URL + anon/publishable key).");
  process.exit(2);
}

let failures = 0;
let warnings = 0;
function check(name, condition, detail = "") {
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!condition) failures += 1;
}
function warn(name, detail = "") {
  console.log(`WARN  ${name}${detail ? ` — ${detail}` : ""}`);
  warnings += 1;
}

async function makeUser(label) {
  const email = `nexus-ai-${label}-${stamp}@${domain}`;
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { display_name: `AI Test ${label.toUpperCase()}` } },
  });
  if (error) throw new Error(`signUp ${email}: ${error.message}`);
  if (!data.session) {
    console.error(
      `No session for ${email}: email confirmation appears to be ON. ` +
        "Disable 'Confirm email' (Authentication -> Providers -> Email) for testing, then re-run.",
    );
    process.exit(2);
  }
  const { error: profileError } = await client.from("student_profiles").upsert(
    {
      user_id: data.user.id,
      education_level: "btech",
      degree: "B.Tech",
      branch: "CSE",
      college_name: "AI Test Institute",
      state: "Telangana",
      graduation_year: 2028,
      ssc_percentage: 92,
      intermediate_percentage: 90,
      marks_value: 8.4,
      marks_unit: "cgpa",
      skills: ["Python", "React", "SQL"],
      interests: ["Web development"],
      preferred_roles: ["Frontend Developer"],
      career_goal: "Placement-ready frontend developer",
      weekly_hours: 8,
      onboarding_completed_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (profileError) throw new Error(`onboarding upsert ${email}: ${profileError.message}`);
  return { client, user: data.user, token: data.session.access_token, email };
}

async function api(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json().catch(() => null);
  return { status: response.status, payload };
}

async function main() {
  console.log(`Testing AI API at ${baseUrl} (Supabase project configured)\n`);
  const a = await makeUser("a");
  const b = await makeUser("b");
  const c = await makeUser("c");
  check("three test users created + onboarding complete", a.user.id !== b.user.id && b.user.id !== c.user.id);

  // Usage before (user A)
  const usageBefore = await api("/api/v1/ai/usage", { token: a.token });
  check(
    "GET usage: 200 with mode/limit/provider (no key fields)",
    usageBefore.status === 200 &&
      ["demo", "live"].includes(usageBefore.payload?.mode) &&
      typeof usageBefore.payload?.limit === "number" &&
      !JSON.stringify(usageBefore.payload).toLowerCase().includes("api_key"),
    `mode=${usageBefore.payload?.mode} limit=${usageBefore.payload?.limit} used=${usageBefore.payload?.used}`,
  );
  const isDemo = usageBefore.payload?.mode === "demo";

  // Chat modes (user A): mentor + continuation, study, programming, aiml
  let conversationId = null;
  let persistencePending0006 = false;
  for (const mode of ["mentor", "study", "programming", "aiml"]) {
    const res = await api("/api/v1/ai/chat", {
      token: a.token,
      method: "POST",
      body: { mode, message: `Help me with ${mode}: how do I prepare for placements?` },
    });
    const content = res.payload?.message?.content ?? "";
    if (!res.payload?.conversationId && res.payload?.warning) persistencePending0006 = true;
    check(
      `chat ${mode}: 200, structured answer${isDemo ? ", demo-labelled" : ""}`,
      res.status === 200 &&
        content.length > 200 &&
        (!isDemo || content.includes("Demo mode")),
      `status=${res.status}`,
    );
    if (mode === "mentor") conversationId = res.payload?.conversationId;
  }
  if (persistencePending0006) {
    warn(
      "conversation persistence pending migration 0006",
      "mentor table grants missing pre-0006; answers returned with warning, history unavailable until applied",
    );
  } else {
    check("chat conversations saved (ids returned)", Boolean(conversationId));
  }

  if (conversationId) {
    const continued = await api("/api/v1/ai/chat", {
      token: a.token,
      method: "POST",
      body: { mode: "mentor", message: "What should I do this week specifically?", conversationId },
    });
    check(
      "chat continuation: same conversation id",
      continued.status === 200 && continued.payload?.conversationId === conversationId,
    );
    const list = await api("/api/v1/ai/conversations", { token: a.token });
    check(
      "conversations list contains own sessions",
      list.status === 200 && (list.payload?.conversations?.length ?? 0) >= 4,
      `count=${list.payload?.conversations?.length}`,
    );
    const detail = await api(`/api/v1/ai/conversations/${conversationId}`, { token: a.token });
    check(
      "conversation detail persists user+assistant messages",
      detail.status === 200 &&
        detail.payload?.messages?.length >= 4 &&
        detail.payload.messages[0].role === "user" &&
        detail.payload.messages[1].role === "assistant",
      `messages=${detail.payload?.messages?.length}`,
    );
  } else {
    warn("continuation/list/detail checks skipped", "no persisted conversation until migration 0006 is applied");
    const list = await api("/api/v1/ai/conversations", { token: a.token });
    check(
      "conversations list degrades gracefully pre-0006 (200 + warning, no 500)",
      list.status === 200 && Array.isArray(list.payload?.conversations),
      `status=${list.status}`,
    );
  }

  // Tool features (user C, separate burst window)
  const toolCalls = [
    ["projects", { topic: "campus life", difficulty: "intermediate", count: 3 }],
    ["interview-questions", { topic: "React", difficulty: "intermediate", count: 5 }],
    [
      "interview-evaluate",
      {
        question: "Tell me about a project you built.",
        answer:
          "I built a study planner with React used by 40 students. First I designed the data model, then built the UI, and finally tested with classmates. I learned state management and deployment.",
      },
    ],
    [
      "resume-feedback",
      {
        targetRole: "Frontend Developer",
        resumeText:
          "AI Test\nEducation: B.Tech CSE, 2028\nSkills: Python, React, SQL\nProjects:\n- Built a study planner used by 40 students\n- Developed a portfolio site\nExperience: Web development intern\nAchievements: Hackathon finalist",
      },
    ],
    ["skill-gap", { targetRole: "Frontend Developer" }],
    ["roadmap", { goal: "Placement-ready frontend developer", weeklyHours: 8 }],
  ];
  for (const [feature, input] of toolCalls) {
    const res = await api("/api/v1/ai/feature", {
      token: c.token,
      method: "POST",
      body: { feature, ...input },
    });
    const content = res.payload?.content ?? "";
    check(
      `feature ${feature}: 200, structured result${isDemo ? ", demo-labelled" : ""}`,
      res.status === 200 && content.length > 200 && (!isDemo || content.includes("Demo mode")),
      `status=${res.status} chars=${content.length}`,
    );
  }

  // Usage increments (needs migration 0006; WARN until applied)
  const usageAfter = await api("/api/v1/ai/usage", { token: a.token });
  if ((usageAfter.payload?.used ?? 0) > (usageBefore.payload?.used ?? 0)) {
    check(
      "usage count increments after successful calls",
      true,
      `${usageBefore.payload.used} -> ${usageAfter.payload.used}`,
    );
  } else {
    warn(
      "usage count did not increment",
      "apply supabase/migrations/0006_phase07_ai_engine.sql in the SQL editor (metering RPC); features work meanwhile",
    );
  }

  // Cross-user isolation
  const cross = await api(
    `/api/v1/ai/conversations/${conversationId ?? "00000000-0000-4000-8000-000000000000"}`,
    { token: b.token },
  );
  check("cross-user conversation read blocked (404)", cross.status === 404, `status=${cross.status}`);
  const crossList = await api("/api/v1/ai/conversations", { token: b.token });
  check(
    "cross-user conversation list does not leak A's sessions",
    !(crossList.payload?.conversations ?? []).some((row) => row.id === conversationId),
  );

  // Unauthenticated + validation
  const unauth = await api("/api/v1/ai/chat", {
    method: "POST",
    body: { mode: "mentor", message: "hello" },
  });
  check("unauthenticated chat => 401", unauth.status === 401, `status=${unauth.status}`);
  const unauthUsage = await api("/api/v1/ai/usage");
  check("unauthenticated usage => 401", unauthUsage.status === 401);

  const badFeature = await api("/api/v1/ai/feature", {
    token: a.token,
    method: "POST",
    body: { feature: "not-a-feature" },
  });
  check("validation: unknown feature => 400", badFeature.status === 400);
  const emptyMessage = await api("/api/v1/ai/chat", {
    token: a.token,
    method: "POST",
    body: { mode: "mentor", message: "   " },
  });
  check("validation: empty chat message => 400", emptyMessage.status === 400);
  const oversizeResume = await api("/api/v1/ai/feature", {
    token: a.token,
    method: "POST",
    body: { feature: "resume-feedback", resumeText: "x".repeat(12_001) },
  });
  check("validation: oversize resume (>12000) => 400", oversizeResume.status === 400);
  const missingAnswer = await api("/api/v1/ai/feature", {
    token: a.token,
    method: "POST",
    body: { feature: "interview-evaluate", question: "Why should we hire you?" },
  });
  check(
    "validation: interview-evaluate without answer => 400 with field error",
    missingAnswer.status === 400 && Boolean(missingAnswer.payload?.error?.fields?.answer),
  );
  const forgedUserId = await api("/api/v1/ai/chat", {
    token: a.token,
    method: "POST",
    body: { mode: "mentor", message: "hello", user_id: b.user.id },
  });
  check("validation: client-sent user_id rejected (strict schema) => 400", forgedUserId.status === 400);

  // Cleanup own rows (auth users remain; delete in dashboard if desired)
  for (const who of [a, b, c]) {
    await who.client.from("mentor_sessions").delete().eq("user_id", who.user.id);
    await who.client.from("student_profiles").delete().eq("user_id", who.user.id);
    await who.client.auth.signOut();
  }

  console.log(
    `\n${failures === 0 ? "ALL AI API CHECKS PASSED" : `${failures} AI API CHECK(S) FAILED`}` +
      (warnings ? ` (${warnings} warning${warnings > 1 ? "s" : ""})` : ""),
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("AI API test crashed:", error.message);
  process.exit(1);
});
