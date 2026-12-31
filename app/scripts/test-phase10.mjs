/**
 * Phase 10 live test: discussions, notifications, administration.
 * Prereqs: app running (PHASE10_BASE_URL default http://127.0.0.1:3100),
 * .env.local Supabase, email confirmation off.
 * Full pass requires migration 0009 (docs/phase10-setup.sql) applied;
 * before that, dependent checks WARN instead of FAIL.
 * Admin checks: set TEST_ADMIN_EMAIL + TEST_ADMIN_PASSWORD for an account
 * whose profiles.role='admin' (promote via SQL, see docs/phase10-setup.sql
 * header / README). Without it, admin-positive checks WARN with instructions;
 * non-admin-blocked checks always run.
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const envPath = new URL("../.env.local", import.meta.url).pathname;
if (existsSync(envPath)) for (const line of readFileSync(envPath, "utf8").split("\n")) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const base = process.env.PHASE10_BASE_URL ?? "http://127.0.0.1:3100";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) { console.error("Missing Supabase env"); process.exit(2); }
let failures = 0, warnings = 0;
const check = (n, c, d = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${n}${d ? ` — ${d}` : ""}`); if (!c) failures++; };
const warn = (n, d = "") => { console.log(`WARN  ${n}${d ? ` — ${d}` : ""}`); warnings++; };
const stamp = Date.now();

async function makeUser(label) {
  const email = `nexus-p10-${label}-${stamp}@gmail.com`;
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signUp({
    email, password: "NexusP10Test!2026",
    options: { data: { display_name: `P10 ${label}` } },
  });
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("No session — email confirmation ON?");
  return { client, token: data.session.access_token, id: data.user.id, email };
}
async function call(path, token, init = {}) {
  const res = await fetch(base + path, { ...init, headers: {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
const post = (path, token, body) => call(path, token, { method: "POST", body: JSON.stringify(body) });

const A = await makeUser("a"), B = await makeUser("b");
check("two test users created", Boolean(A.token && B.token));

// --- Unauthenticated + forged role/id ---
let r = await call("/api/v1/discussions", null);
check("unauth discussions blocked 401", r.status === 401, `status=${r.status}`);
r = await call("/api/v1/notifications", null);
check("unauth notifications blocked 401", r.status === 401);
r = await post("/api/v1/discussions", A.token, {
  title: "Forged owner attempt post", body: "This body is long enough to pass validation checks.",
  category: "general", postType: "discussion", tags: [], user_id: B.id, role: "admin",
});
check("client-sent user_id/role rejected 400", r.status === 400, `status=${r.status}`);

// --- Create question (XSS payload must be stripped) ---
r = await post("/api/v1/discussions", A.token, {
  title: `How to prepare DSA in 60 days? ${stamp}`,
  body: "<script>alert(1)</script>I am in 3rd year CSE. What daily plan works for placements?",
  category: "placements", postType: "question", tags: ["dsa", "placements"],
});
const migrationPending = r.status === 503;
if (migrationPending) {
  warn("discussions create", "migration 0009 not applied yet — apply docs/phase10-setup.sql, then re-run");
} else {
  check("create question 201", r.status === 201, `status=${r.status} ${JSON.stringify(r.data).slice(0, 160)}`);
  check("XSS stripped from post body", !JSON.stringify(r.data).includes("<script>"));
}
const postId = r.data?.post?.id;

if (postId) {
  // search / filter / sort
  r = await call(`/api/v1/discussions?q=${encodeURIComponent("DSA in 60")}`, B.token);
  check("search finds post", r.status === 200 && r.data.posts?.some((p) => p.id === postId));
  r = await call("/api/v1/discussions?category=placements&type=question&sort=top", B.token);
  check("category+type filter, top sort", r.status === 200 && r.data.posts?.some((p) => p.id === postId));
  r = await call("/api/v1/discussions?category=academics", B.token);
  check("category filter excludes", r.status === 200 && !r.data.posts?.some((p) => p.id === postId));
  check("no email exposed in feed", !JSON.stringify(r.data).includes("@gmail.com"));

  // B answers, A replies -> notifications both ways
  r = await post("/api/v1/discussions/actions", B.token,
    { action: "comment", postId, body: "Solve 2 problems daily and revise patterns every Sunday." });
  check("B answers question 201", r.status === 201, `status=${r.status}`);
  const answerId = r.data?.comment?.id;
  r = await post("/api/v1/discussions/actions", B.token,
    { action: "comment", postId, body: "Solve 2 problems daily and revise patterns every Sunday." });
  check("duplicate comment blocked 409", r.status === 409, `status=${r.status}`);
  r = await post("/api/v1/discussions/actions", A.token,
    { action: "comment", postId, parentCommentId: answerId, body: "Thanks! Which pattern order do you suggest?" });
  check("A replies (threaded) 201", r.status === 201 && r.data.comment.parent_comment_id === answerId);

  // like + save + accept
  r = await post("/api/v1/discussions/actions", B.token,
    { action: "toggle_like", targetType: "post", targetId: postId });
  check("like post toggles on", r.status === 200 && r.data.active === true);
  r = await post("/api/v1/discussions/actions", B.token, { action: "toggle_save", postId });
  check("save post toggles on", r.status === 200 && r.data.active === true);
  r = await call("/api/v1/discussions?saved=1", B.token);
  check("saved tab contains post", r.data.posts?.some((p) => p.id === postId));
  r = await post("/api/v1/discussions/actions", B.token,
    { action: "accept_answer", postId, commentId: answerId });
  check("non-owner accept blocked 403", r.status === 403, `status=${r.status}`);
  r = await post("/api/v1/discussions/actions", A.token,
    { action: "accept_answer", postId, commentId: answerId });
  check("owner accepts answer", r.status === 200, `status=${r.status}`);

  // detail + permissions
  r = await call(`/api/v1/discussions/${postId}`, B.token);
  check("detail threaded comments + accepted flag",
    r.status === 200 && r.data.comments?.length >= 2 &&
    r.data.comments.some((c) => c.accepted) &&
    r.data.comments.some((c) => c.parent_comment_id === answerId));
  r = await call(`/api/v1/discussions/${postId}`, B.token,
    { method: "PATCH", body: JSON.stringify({ title: "Hijacked title attempt here" }) });
  check("non-owner edit blocked 403", r.status === 403, `status=${r.status}`);
  r = await call(`/api/v1/discussions/${postId}`, A.token,
    { method: "PATCH", body: JSON.stringify({ title: `DSA in 60 days — updated plan ${stamp}` }) });
  check("owner edit works", r.status === 200, `status=${r.status}`);
  r = await post("/api/v1/discussions/actions", A.token,
    { action: "edit_comment", commentId: answerId, body: "Edited by someone else entirely." });
  check("non-owner comment edit blocked 403", r.status === 403);

  // report
  r = await post("/api/v1/discussions/actions", B.token,
    { action: "report", targetType: "post", targetId: postId, reason: "spam", details: "test report" });
  check("report post created", r.status === 201, `status=${r.status}`);
  const reportId = r.data?.report?.id;
  r = await post("/api/v1/discussions/actions", B.token,
    { action: "report", targetType: "post", targetId: postId, reason: "spam" });
  check("duplicate report blocked 409", r.status === 409);

  // notifications: A got comment+like, B got reply; isolation + read flow
  r = await call("/api/v1/notifications", A.token);
  const aTypes = (r.data.notifications ?? []).map((n) => n.type);
  check("A notified of comment + like", aTypes.includes("comment") && aTypes.includes("like"),
    `types=${aTypes.join(",")}`);
  check("A unread count > 0", (r.data.unread ?? 0) > 0);
  const aNotifId = r.data.notifications?.[0]?.id;
  r = await call("/api/v1/notifications", B.token);
  check("B notified of reply", (r.data.notifications ?? []).some((n) => n.type === "reply"));
  check("B does not see A's notifications",
    !(r.data.notifications ?? []).some((n) => n.id === aNotifId));
  r = await post("/api/v1/notifications", B.token, { action: "mark_read", id: aNotifId });
  check("cross-user mark-read blocked 404", r.status === 404, `status=${r.status}`);
  r = await post("/api/v1/notifications", A.token, { action: "mark_all_read" });
  check("mark all read works", r.status === 200);
  r = await call("/api/v1/notifications", A.token);
  check("unread zero after mark-all", r.data.unread === 0, `unread=${r.data.unread}`);
  r = await post("/api/v1/notifications", A.token, { action: "generate_reminders" });
  check("learning reminder generated (in-app, no email)",
    r.status === 200 && r.data.emailSent === false, `status=${r.status}`);
  r = await call("/api/v1/notifications", A.token);
  check("learning reminder present",
    (r.data.notifications ?? []).some((n) => n.type === "learning_reminder"));

  // rate limit: fresh user C, 5 posts/day
  const C = await makeUser("c");
  let last = 0;
  for (let i = 0; i < 6; i++) {
    const rr = await post("/api/v1/discussions", C.token, {
      title: `Rate limit probe post ${i} ${stamp}`,
      body: "Probing the daily posting limit with a sufficiently long body text.",
      category: "general", postType: "discussion", tags: [],
    });
    last = rr.status;
  }
  check("posting rate limit 5/day (429)", last === 429, `status=${last}`);

  // owner delete
  r = await call(`/api/v1/discussions/${postId}`, B.token, { method: "DELETE" });
  check("non-owner delete blocked 403", r.status === 403);
  // keep post for admin moderation test below; delete at end if no admin
  globalThis.__p10 = { postId, reportId, answerId };
}

// --- Admin permissions: non-admin blocked everywhere (separate from user) ---
for (const [method, path, body] of [
  ["GET", "/api/v1/admin/overview"], ["GET", "/api/v1/admin/users"],
  ["GET", "/api/v1/admin/colleges"], ["GET", "/api/v1/admin/content"],
  ["GET", "/api/v1/admin/reports"],
  ["POST", "/api/v1/admin/users", { userId: B.id, action: "promote" }],
  ["POST", "/api/v1/admin/content", { targetType: "post", targetId: B.id, action: "remove" }],
  ["POST", "/api/v1/admin/reports", { reportId: B.id, action: "dismiss" }],
]) {
  const rr = await call(path, A.token, body ? { method, body: JSON.stringify(body) } : { method });
  check(`non-admin blocked ${method} ${path} (403)`, rr.status === 403, `status=${rr.status}`);
}
// forged role header must not help
r = await fetch(base + "/api/v1/admin/overview", {
  headers: { Authorization: `Bearer ${A.token}`, "x-role": "admin" },
}).then(async (res) => ({ status: res.status }));
check("forged x-role header ignored (403)", r.status === 403);

// --- Admin positive checks (needs a real admin account) ---
const adminEmail = process.env.TEST_ADMIN_EMAIL, adminPassword = process.env.TEST_ADMIN_PASSWORD;
if (!adminEmail || !adminPassword) {
  warn("admin positive checks",
    "set TEST_ADMIN_EMAIL/TEST_ADMIN_PASSWORD after promoting an account: " +
    "update public.profiles set role='admin' where id=(select id from auth.users where email='you@example.com');");
} else {
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email: adminEmail, password: adminPassword });
  if (error || !data.session) {
    check("admin sign-in", false, error?.message ?? "no session");
  } else {
    const T = data.session.access_token;
    r = await call("/api/v1/admin/overview", T);
    check("admin overview real aggregates", r.status === 200 && typeof r.data.stats?.users === "number",
      `status=${r.status}`);
    r = await call("/api/v1/admin/users", T);
    check("admin user list, no email/personal fields",
      r.status === 200 && !JSON.stringify(r.data).includes("@gmail.com") &&
      !("marks_value" in (r.data.users?.[0] ?? {})));
    r = await post("/api/v1/admin/users", T, { userId: data.user.id, action: "demote" });
    check("admin cannot demote self 400", r.status === 400, `status=${r.status}`);
    const slug = `p10-test-college-${stamp}`;
    r = await post("/api/v1/admin/colleges", T, {
      name: `P10 Test College ${stamp}`, slug, city: "Hyderabad", state: "Telangana",
      type: "private", sourceUrl: "https://example.edu.in/official",
      sourceName: "Official website", lastVerifiedAt: new Date().toISOString().slice(0, 10),
      isPublished: false,
    });
    check("admin creates college with source 201", r.status === 201, `status=${r.status}`);
    const collegeId = r.data?.college?.id;
    r = await post("/api/v1/admin/colleges", T, {
      name: "No Source College", slug: `${slug}-2`, city: "Pune", state: "Maharashtra", type: "private",
    });
    check("college without source rejected 400", r.status === 400, `status=${r.status}`);
    if (collegeId) {
      r = await call("/api/v1/admin/colleges", T, {
        method: "PATCH", body: JSON.stringify({ id: collegeId, isPublished: true }),
      });
      check("admin publishes college", r.status === 200 && r.data.college.is_published === true);
    }
    const ctx = globalThis.__p10;
    if (ctx?.reportId) {
      r = await post("/api/v1/admin/reports", T, { reportId: ctx.reportId, action: "dismiss" });
      check("admin resolves report", r.status === 200, `status=${r.status}`);
      r = await call("/api/v1/notifications", B.token);
      check("reporter notified of moderation outcome",
        (r.data.notifications ?? []).some((n) => n.type === "moderation"));
    }
    if (ctx?.postId) {
      r = await post("/api/v1/admin/content", T,
        { targetType: "post", targetId: ctx.postId, action: "remove", reason: "test" });
      check("admin removes post", r.status === 200 && r.data.status === "removed");
      r = await call(`/api/v1/discussions/${ctx.postId}`, B.token);
      check("removed post hidden from other users 404", r.status === 404);
      r = await post("/api/v1/admin/content", T,
        { targetType: "post", targetId: ctx.postId, action: "restore" });
      check("admin restores post", r.status === 200 && r.data.status === "published");
    }
    r = await call("/api/v1/admin/overview", T);
    check("audit log records admin actions", (r.data.recentActions ?? []).length > 0);
  }
}

console.log(failures === 0
  ? `\nALL PHASE 10 CHECKS PASSED (${warnings} warnings)`
  : `\n${failures} FAILURES, ${warnings} warnings`);
process.exit(failures ? 1 : 0);
