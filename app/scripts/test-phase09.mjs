/**
 * Phase 09 live test: resume analyser, interview prep, roadmap.
 * Prereqs: app running (PHASE09_BASE_URL default http://127.0.0.1:3100),
 * .env.local Supabase, email confirmation off. Storage/persistence checks
 * WARN before migration 0008 is applied, PASS after.
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const envPath = new URL("../.env.local", import.meta.url).pathname;
if (existsSync(envPath)) for (const line of readFileSync(envPath, "utf8").split("\n")) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const base = process.env.PHASE09_BASE_URL ?? "http://127.0.0.1:3100";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) { console.error("Missing Supabase env"); process.exit(2); }
let failures = 0, warnings = 0;
const check = (n, c, d = "") => { console.log(`${c ? "PASS" : "FAIL"}  ${n}${d ? ` — ${d}` : ""}`); if (!c) failures++; };
const warn = (n, d = "") => { console.log(`WARN  ${n}${d ? ` — ${d}` : ""}`); warnings++; };

async function makeUser(label) {
  const email = `nexus-p09-${label}-${Date.now()}@gmail.com`;
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signUp({ email, password: "NexusP09Test!2026",
    options: { data: { display_name: `P09 ${label}` } } });
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("No session — email confirmation ON?");
  // onboarding profile so personalisation has real data
  await client.from("student_profiles").upsert({
    user_id: data.user.id, education_level: "btech", degree: "B.Tech",
    branch: "Computer Science", college_name: "Test Institute", state: "Telangana",
    graduation_year: 2027, skills: ["Python", "SQL", "React"],
    interests: ["Machine Learning"], preferred_roles: ["Software Developer"],
    career_goal: "Get a software developer role", weekly_hours: 8,
    onboarding_completed_at: new Date().toISOString(),
  });
  return { client, token: data.session.access_token, id: data.user.id };
}
async function call(path, token, init = {}) {
  const isForm = init.body instanceof FormData;
  const res = await fetch(base + path, { ...init, headers: {
    ...(isForm ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

/** Minimal valid 1-page PDF with extractable text. */
function makePdf(lines) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const content = "BT /F1 11 Tf 50 780 Td " + lines.map((l, i) =>
    `${i ? "0 -16 Td " : ""}(${esc(l)}) Tj`).join(" ") + " ET";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n"; const offsets = [];
  objs.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
    offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n `).join("\n") +
    `\ntrailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, "latin1");
}

const RESUME_LINES = [
  "Priya Sharma", "priya.sharma@example.com | +91 98765 43210 | Hyderabad",
  "EDUCATION", "B.Tech Computer Science, Test Institute, 2023-2027, CGPA 8.7",
  "TECHNICAL SKILLS", "Python, SQL, React, JavaScript, Git, Machine Learning, Pandas",
  "PROJECTS", "Placement Predictor - Built ML model with Python and Pandas, improved accuracy by 18%",
  "Campus Chat App - React and Node.js app used by 400 students, reduced load time by 35%",
  "EXPERIENCE", "Software Intern, Example Labs, Jun 2025 - Aug 2025",
  "Automated reports with Python, saving 6 hours weekly for the team",
  "CERTIFICATIONS", "Google Data Analytics Certificate, 2025",
];
const JD = "Software Developer role requiring Python, SQL, React, REST APIs, Docker and testing experience.";

const A = await makeUser("a"), B = await makeUser("b");
check("two test users created", Boolean(A.token && B.token));

// --- Resume: PDF upload ---
const form = new FormData();
form.append("file", new Blob([makePdf(RESUME_LINES)], { type: "application/pdf" }), "priya-resume.pdf");
form.append("targetRole", "Software Developer");
form.append("jobDescription", JD);
let r = await call("/api/v1/resume", A.token, { method: "POST", body: form });
check("resume PDF upload + analysis 201", r.status === 201, `status=${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
const report = r.data.report ?? {};
check("structured report sections", Boolean(report.strengths?.length && report.weaknesses && report.improvements?.length));
check("ATS disclaimer present", /not.*employer|estimate/i.test(JSON.stringify(report)));
check("extraction found skills (Python/React)", /python/i.test(JSON.stringify(report)) && /react/i.test(JSON.stringify(report)));
if (r.data.storageWarning) warn("private storage bucket pending migration 0008", r.data.storageWarning);
else check("PDF stored in private bucket", r.data.storageStored === true);
const resumeId = r.data.resume?.id;
if (resumeId) {
  r = await call(`/api/v1/resume/${resumeId}`, B.token);
  check("cross-user resume blocked (404)", r.status === 404, `status=${r.status}`);
  r = await call(`/api/v1/resume/${resumeId}?download=1`, B.token);
  check("cross-user download blocked", [404, 403].includes(r.status), `status=${r.status}`);
} else warn("resume persistence pending migration 0008");

// invalid files
const badForm = new FormData();
badForm.append("file", new Blob(["not a pdf"], { type: "application/pdf" }), "fake.pdf");
r = await call("/api/v1/resume", A.token, { method: "POST", body: badForm });
check("non-PDF rejected", [400, 415, 422].includes(r.status), `status=${r.status}`);
const bigForm = new FormData();
bigForm.append("file", new Blob([Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(5 * 1024 * 1024 + 10)])], { type: "application/pdf" }), "big.pdf");
r = await call("/api/v1/resume", A.token, { method: "POST", body: bigForm });
check("oversize PDF rejected", [400, 413, 422].includes(r.status), `status=${r.status}`);
r = await call("/api/v1/resume", null, { method: "POST", body: JSON.stringify({ text: RESUME_LINES.join("\n") }) });
check("unauth resume blocked 401", r.status === 401);
r = await call("/api/v1/resume", A.token, { method: "POST",
  body: JSON.stringify({ text: RESUME_LINES.join("\n"), targetRole: "Software Developer", user_id: B.id }) });
check("client-sent user_id rejected 400", r.status === 400, `status=${r.status}`);
// paste-text fallback
r = await call("/api/v1/resume", A.token, { method: "POST",
  body: JSON.stringify({ text: RESUME_LINES.join("\n"), targetRole: "Software Developer", jobDescription: JD }) });
check("paste-text analysis works", r.status === 201 && Boolean(r.data.report), `status=${r.status}`);

// --- Interview prep ---
r = await call("/api/v1/interviews", A.token, { method: "POST",
  body: JSON.stringify({ action: "start", topic: "Python", difficulty: "easy", targetRole: "Software Developer", count: 2 }) });
const session = r.data.session, questions = r.data.questions ?? [];
if (r.status === 503) warn("interview persistence pending migration 0008 grants");
else {
  check("interview session start 201", r.status === 201, `status=${r.status}`);
  check("questions generated", questions.length === 2 && Boolean(questions[0]?.questionText ?? questions[0]?.question_text));
}
if (session?.id && questions[0]?.id) {
  r = await call("/api/v1/interviews", A.token, { method: "POST", body: JSON.stringify({
    action: "answer", sessionId: session.id, answerId: questions[0].id,
    answer: "A list is mutable and ordered, for example [1,2,3] can be appended to. A tuple is immutable, for example (1,2,3), which makes it safer as a dictionary key and slightly faster. In my project I used tuples for fixed coordinates and lists for changing student records, which kept the data model clear." }) });
  check("answer evaluated with rubric", r.status === 200 && /correctness/i.test(JSON.stringify(r.data)), `status=${r.status}`);
  check("score labelled AI-assessed", /AI-assessed|estimate/i.test(JSON.stringify(r.data)));
  r = await call(`/api/v1/interviews/${session.id}`, B.token);
  check("cross-user session blocked 404", r.status === 404, `status=${r.status}`);
}
r = await call("/api/v1/interviews", null);
check("unauth interviews blocked 401", r.status === 401);

// --- Roadmap ---
r = await call("/api/v1/roadmap", A.token, { method: "POST",
  body: JSON.stringify({ goal: "Become a software developer", targetRole: "Software Developer", experienceLevel: "student", weeklyHours: 8 }) });
const milestones = r.data.milestones ?? [];
if (r.status === 503) warn("roadmap persistence pending migration 0008 grants");
else {
  check("roadmap generated 201", r.status === 201, `status=${r.status}`);
  check("roadmap milestones personalised", milestones.length >= 8, `count=${milestones.length}`);
  check("no fabricated certificates/offers disclaimer", /certificate|offer|guarantee/i.test(JSON.stringify(r.data)));
}
if (milestones[0]?.id) {
  r = await call(`/api/v1/roadmap/items/${milestones[0].id}`, B.token,
    { method: "PATCH", body: JSON.stringify({ status: "done" }) });
  check("cross-user roadmap item blocked 404", r.status === 404, `status=${r.status}`);
  r = await call(`/api/v1/roadmap/items/${milestones[0].id}`, A.token,
    { method: "PATCH", body: JSON.stringify({ status: "done" }) });
  check("complete milestone + progress", r.status === 200 && (r.data.progress?.percent ?? r.data.progress?.completionPercent ?? 0) > 0,
    JSON.stringify(r.data.progress ?? {}));
  r = await call("/api/v1/roadmap", A.token);
  check("roadmap persisted with progress", r.status === 200 && Boolean(r.data.roadmap));
}
r = await call("/api/v1/roadmap", null);
check("unauth roadmap blocked 401", r.status === 401);

console.log(failures ? `\n${failures} FAILURES (${warnings} warnings)` :
  `\nALL PHASE 09 CHECKS PASSED (${warnings} warnings)`);
process.exit(failures ? 1 : 0);
