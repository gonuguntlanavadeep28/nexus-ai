/**
 * Phase 10 authenticated screenshots (v9-phase10): discussions, post detail,
 * notifications, admin overview/users (honest Admins-only state for a normal
 * student; real admin data after promotion), mobile discussions.
 * Requires production server on :3100 and .env.local.
 * Usage: node scripts/screenshots-phase10.mjs
 */
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { existsSync, mkdirSync, readFileSync } from "node:fs";

const envPath = new URL("../.env.local", import.meta.url).pathname;
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^"|"$/g, "");
  }
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const base = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3100";
if (!url || !anonKey) { console.error("Missing Supabase env."); process.exit(2); }

const stamp = Date.now();
const email = process.env.TEST_ADMIN_EMAIL ?? `nexus-shots10-${stamp}@gmail.com`;
const password = process.env.TEST_ADMIN_PASSWORD ?? "NexusShots!2026";
const client = createClient(url, anonKey, { auth: { persistSession: false } });
let session;
if (process.env.TEST_ADMIN_EMAIL) {
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) { console.error("Admin sign-in failed:", error?.message); process.exit(2); }
  session = data.session;
} else {
  const { data, error } = await client.auth.signUp({
    email, password, options: { data: { display_name: "Asha Verma" } },
  });
  if (error || !data.session) { console.error("Signup failed:", error?.message ?? "no session"); process.exit(2); }
  session = data.session;
  await client.from("student_profiles").upsert({
    user_id: data.user.id, education_level: "btech", degree: "B.Tech", branch: "CSE",
    college_name: "Screenshot Institute of Technology", state: "Telangana",
    graduation_year: 2028, skills: ["Python", "React", "SQL"],
    interests: ["Web development"], preferred_roles: ["Frontend Developer"],
    career_goal: "Placement-ready frontend developer", weekly_hours: 8,
    onboarding_completed_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
}

// Seed one discussion via API when migration 0009 is applied (honest skip else).
let postPath = null;
try {
  const res = await fetch(`${base}/api/v1/discussions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({
      title: "How are you preparing DSA alongside semester exams?",
      body: "I am in 3rd year CSE with placements next year. Sharing my plan and looking for what worked for seniors.",
      category: "placements", postType: "question", tags: ["dsa", "placements"],
    }),
  });
  const d = await res.json().catch(() => ({}));
  if (d.post?.id) postPath = `/discussions/${d.post.id}`;
  else console.log("seed post skipped (migration pending?):", res.status);
} catch (e) { console.log("seed post skipped:", e.message); }

const fallback =
  "/home/hatch/workspace/tools/video-skills/faceless-shorts-home/chrome-headless-shell/chrome-headless-shell";
const executablePath = existsSync(fallback) ? fallback : undefined;
mkdirSync(new URL("../screenshots", import.meta.url), { recursive: true });
const shot = (name) => new URL(`../screenshots/${name}.png`, import.meta.url).pathname;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
const page = await context.newPage();
await page.goto(`${base}/login`, { waitUntil: "networkidle" });
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password").fill(password);
await page.getByRole("button", { name: /Sign in/ }).click();
await page.waitForURL(/\/dashboard/, { timeout: 30000 });

const shots = [
  ["/discussions", "discussions-desktop-v9-phase10"],
  ...(postPath ? [[postPath, "discussion-post-v9-phase10"]] : []),
  ["/notifications", "notifications-desktop-v9-phase10"],
  ["/admin", "admin-overview-v9-phase10"],
  ["/admin/users", "admin-users-v9-phase10"],
];
for (const [path, name] of shots) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: shot(name) });
  console.log("saved", name);
}
await page.setViewportSize({ width: 412, height: 915 });
await page.goto(`${base}/discussions`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.screenshot({ path: shot("discussions-mobile-v9-phase10") });
console.log("saved discussions-mobile-v9-phase10");
await browser.close();
