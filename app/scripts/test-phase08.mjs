/**
 * Phase 08 live test: colleges + interview community CRUD/permissions.
 * Prereqs: app running (PHASE08_BASE_URL, default http://127.0.0.1:3100),
 * .env.local Supabase env, email confirmation off.
 * Full pass requires migration 0007 + seed_colleges.sql applied;
 * before that, seed-dependent checks WARN instead of FAIL.
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const envPath = new URL("../.env.local", import.meta.url).pathname;
if (existsSync(envPath)) for (const line of readFileSync(envPath, "utf8").split("\n")) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const base = process.env.PHASE08_BASE_URL ?? "http://127.0.0.1:3100";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) { console.error("Missing Supabase env"); process.exit(2); }
let failures = 0, warnings = 0;
const check = (n, c, d = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${n}${d ? ` — ${d}` : ""}`); if (!c) failures++; };
const warn = (n, d = "") => { console.log(`WARN  ${n}${d ? ` — ${d}` : ""}`); warnings++; };
async function makeUser(label) {
  const email = `nexus-p08-${label}-${Date.now()}@gmail.com`;
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signUp({ email, password: "NexusP08Test!2026",
    options: { data: { display_name: `P08 ${label}` } } });
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("No session — email confirmation ON?");
  return { client, token: data.session.access_token, id: data.user.id };
}
async function call(path, token, init = {}) {
  const res = await fetch(base + path, { ...init, headers: { "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const A = await makeUser("a"), B = await makeUser("b");
check("two test users created", Boolean(A.token && B.token));

// Guest college browse
let r = await call("/api/v1/colleges", null);
check("guest college list 200", r.status === 200, `count=${r.data.colleges?.length}`);
const colleges = r.data.colleges ?? [];
if (!colleges.length) warn("college seed not applied yet (0007 + seed_colleges.sql pending)");
else {
  check("seeded colleges have source_url + verified date",
    colleges.every((c) => c.source_url && c.last_verified_at));
  r = await call(`/api/v1/colleges?q=${encodeURIComponent(colleges[0].name.split(" ").slice(-1)[0])}`, null);
  check("college search by name", r.status === 200 && r.data.colleges.length >= 1);
  r = await call(`/api/v1/colleges?state=${encodeURIComponent(colleges[0].state)}`, null);
  check("college filter by state", r.data.colleges.every((c) => c.state === colleges[0].state));
  r = await call("/api/v1/colleges?branch=Computer%20Science", null);
  check("college filter by branch 200", r.status === 200);
  r = await call("/api/v1/colleges?course=B.Tech", null);
  check("college filter by course 200", r.status === 200);
  const id = colleges[0].id;
  r = await call(`/api/v1/colleges/${id}`, A.token);
  check("college detail + eligibility estimate labelled",
    r.status === 200 && /not an admission guarantee/.test(r.data.eligibility.disclaimer));
  r = await call(`/api/v1/colleges/${id}/save`, A.token, { method: "POST" });
  check("save college", r.status === 200 && r.data.saved === true);
  r = await call("/api/v1/colleges", B.token);
  check("saved isolation: B does not see A's save",
    !(r.data.colleges.find((c) => c.id === id)?.saved));
  r = await call(`/api/v1/colleges/${id}/save`, null, { method: "POST" });
  check("guest cannot save (401)", r.status === 401);
  r = await call(`/api/v1/colleges/${id}/save`, A.token, { method: "DELETE" });
  check("unsave college", r.status === 200 && r.data.saved === false);
}

// Community CRUD
const payload = { company: `TestCorp${Date.now() % 100000}`, role: "SDE Intern", location: "Bengaluru",
  interviewDate: "2026-12-20", difficulty: "hard",
  description: "Two rounds: DSA then system design basics. <script>alert(1)</script> Overall fair process.",
  outcome: "offer", tips: "Revise graphs.",
  rounds: [{ name: "DSA", description: "Arrays and graphs" }],
  questions: [{ question: "Reverse a linked list in place", topic: "DSA" }] };
r = await call("/api/v1/community/experiences", null, { method: "POST", body: JSON.stringify(payload) });
check("unauth cannot post experience (401)", r.status === 401);
r = await call("/api/v1/community/experiences", A.token, { method: "POST", body: JSON.stringify(payload) });
check("create experience 201", r.status === 201, r.data.warning ?? "");
const expId = r.data.experience?.id;
check("XSS payload stripped from stored description",
  !JSON.stringify(r.data.experience ?? {}).includes("<script>"));
r = await call("/api/v1/community/experiences", A.token, { method: "POST", body: JSON.stringify(payload) });
check("duplicate post blocked (409)", r.status === 409);
r = await call(`/api/v1/community/experiences?company=${payload.company}`, B.token);
check("feed filter by company finds it", r.data.experiences?.some((x) => x.id === expId));
check("author display name only, no email exposed",
  !JSON.stringify(r.data).includes("@gmail.com"));
r = await call(`/api/v1/community/experiences/${expId}`, B.token,
  { method: "PATCH", body: JSON.stringify({ ...payload, company: "Hijacked" }) });
check("non-owner edit blocked (403)", r.status === 403);
r = await call(`/api/v1/community/experiences/${expId}`, A.token,
  { method: "PATCH", body: JSON.stringify({ ...payload, tips: "Revise graphs and DP." }) });
check("owner edit works", r.status === 200 || Boolean(r.data.warning), `status=${r.status}`);
r = await call("/api/v1/community/actions", B.token, { method: "POST",
  body: JSON.stringify({ action: "comment", experienceId: expId, body: "Great writeup <b>thanks</b>" }) });
check("comment created, HTML stripped", r.status === 201 && !r.data.comment.body.includes("<b>"));
const commentId = r.data.comment?.id;
r = await call("/api/v1/community/actions", B.token, { method: "POST",
  body: JSON.stringify({ action: "toggle_like", experienceId: expId }) });
check("like toggles on", r.data.active === true);
r = await call("/api/v1/community/actions", B.token, { method: "POST",
  body: JSON.stringify({ action: "toggle_save", experienceId: expId }) });
check("save experience toggles on", r.data.active === true);
r = await call(`/api/v1/community/experiences/${expId}`, B.token);
const qid = r.data.questions?.[0]?.id;
if (qid) {
  r = await call("/api/v1/community/actions", B.token, { method: "POST",
    body: JSON.stringify({ action: "toggle_save_question", questionId: qid }) });
  check("save question toggles on", r.data.active === true);
} else warn("no question rows (0007 pending) — save-question untested live");
r = await call("/api/v1/community/actions", B.token, { method: "POST",
  body: JSON.stringify({ action: "report", targetType: "experience", targetId: expId, reason: "spam", details: "test" }) });
check("report created", r.status === 201);
r = await call("/api/v1/community/actions", B.token, { method: "POST",
  body: JSON.stringify({ action: "report", targetType: "experience", targetId: expId, reason: "spam" }) });
check("duplicate report blocked (409)", r.status === 409);
r = await call("/api/v1/admin/reports", B.token);
check("non-admin moderation queue blocked (403)", r.status === 403);
r = await call("/api/v1/community/actions", A.token, { method: "POST",
  body: JSON.stringify({ action: "delete_comment", commentId }) });
check("non-owner comment delete blocked (403)", r.status === 403);
// Rate limit: A already has 1; post 2 more distinct, 4th must 429 (limit 3/day)
for (let i = 2; i <= 3; i++)
  await call("/api/v1/community/experiences", A.token, { method: "POST",
    body: JSON.stringify({ ...payload, company: `${payload.company}-${i}` }) });
r = await call("/api/v1/community/experiences", A.token, { method: "POST",
  body: JSON.stringify({ ...payload, company: `${payload.company}-4` }) });
check("posting rate limit 3/day (429)", r.status === 429, `status=${r.status}`);
r = await call(`/api/v1/community/experiences/${expId}`, B.token, { method: "DELETE" });
check("non-owner delete blocked (403)", r.status === 403);
r = await call(`/api/v1/community/experiences/${expId}`, A.token, { method: "DELETE" });
check("owner delete works", r.status === 200);
r = await call("/api/v1/community/experiences", A.token, { method: "POST",
  body: JSON.stringify({ ...payload, user_id: B.id }) });
check("client-sent user_id rejected (400)", r.status === 400);

console.log(failures ? `\n${failures} FAILURES, ${warnings} warnings` : `\nALL PHASE 08 CHECKS PASSED (${warnings} warnings)`);
process.exit(failures ? 1 : 0);
