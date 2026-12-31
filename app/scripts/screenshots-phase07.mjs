/**
 * Phase 07 authenticated screenshots (v5-phase07): mentor desktop/mobile,
 * AI hub, dashboard — via a fresh Supabase test user logged in through
 * the real UI. Requires the production server on :3100 and .env.local.
 * Usage: node scripts/screenshots-phase07.mjs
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
if (!url || !anonKey) {
  console.error("Missing Supabase env; cannot take authenticated screenshots.");
  process.exit(2);
}

const stamp = Date.now();
const email = `nexus-shots-${stamp}@gmail.com`;
const password = "NexusShots!2026";
const client = createClient(url, anonKey, { auth: { persistSession: false } });
const { data, error } = await client.auth.signUp({
  email,
  password,
  options: { data: { display_name: "Asha Verma" } },
});
if (error || !data.session) {
  console.error("Test user signup failed:", error?.message ?? "no session (email confirmation on?)");
  process.exit(2);
}
await client.from("student_profiles").upsert(
  {
    user_id: data.user.id,
    education_level: "btech",
    degree: "B.Tech",
    branch: "CSE",
    college_name: "Screenshot Institute of Technology",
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

const fallback =
  "/home/hatch/workspace/tools/video-skills/faceless-shorts-home/chrome-headless-shell/chrome-headless-shell";
const executablePath = existsSync(fallback) ? fallback : undefined;
mkdirSync(new URL("../screenshots", import.meta.url), { recursive: true });
const shot = (name) => new URL(`../screenshots/${name}.png`, import.meta.url).pathname;

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
const page = await context.newPage();

// Real UI login.
await page.goto(`${base}/login`, { waitUntil: "networkidle" });
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password").fill(password);
await page.getByRole("button", { name: /Sign in/ }).click();
await page.waitForURL(/\/dashboard/, { timeout: 30_000 });
await page.getByRole("heading", { level: 1 }).waitFor({ timeout: 30_000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: shot("dashboard-desktop-v5-phase07") });
console.log("saved screenshots/dashboard-desktop-v5-phase07.png");

// Mentor: ask a question so the demo answer + badge are visible.
await page.goto(`${base}/mentor`, { waitUntil: "networkidle" });
await page.getByLabel("Message your mentor").fill("How do I prepare for placements this semester?");
await page.getByRole("button", { name: /^Send/ }).click();
await page.getByText("Facts from your profile").first().waitFor({ timeout: 30_000 });
await page.waitForTimeout(800);
await page.screenshot({ path: shot("mentor-desktop-v5-phase07") });
console.log("saved screenshots/mentor-desktop-v5-phase07.png");

// AI hub: roadmap tab, run it.
await page.goto(`${base}/ai?tab=roadmap`, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: /Career roadmap/ }).first().waitFor({ timeout: 30_000 });
await page.locator('form button[type="submit"]').click();
await page.getByText("Phase 1").first().waitFor({ timeout: 30_000 });
await page.waitForTimeout(800);
await page.screenshot({ path: shot("ai-hub-desktop-v5-phase07") });
console.log("saved screenshots/ai-hub-desktop-v5-phase07.png");

// Mobile mentor (same authenticated context, new page size).
const mobile = await context.newPage();
await mobile.setViewportSize({ width: 412, height: 915 });
await mobile.goto(`${base}/mentor`, { waitUntil: "networkidle" });
await mobile.getByRole("heading", { level: 1 }).waitFor({ timeout: 30_000 });
await mobile.waitForTimeout(1000);
await mobile.screenshot({ path: shot("mentor-mobile-v5-phase07") });
console.log("saved screenshots/mentor-mobile-v5-phase07.png");

await browser.close();
await client.from("student_profiles").delete().eq("user_id", data.user.id);
await client.auth.signOut();
console.log("done (test user rows cleaned; auth user remains for dashboard deletion if desired)");
