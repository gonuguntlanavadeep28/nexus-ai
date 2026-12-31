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
await page.goto(`${base}/colleges`, { waitUntil: "networkidle" });
await page.getByRole("heading", { level: 1 }).waitFor();
await page.waitForTimeout(1200);
await page.screenshot({ path: shot("colleges-desktop-v7-phase08-live") });
console.log("saved colleges-desktop-v7-phase08-live");
await page.goto(`${base}/colleges/iit-madras`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await page.screenshot({ path: shot("college-detail-v7-phase08-live") });
console.log("saved college-detail-v7-phase08-live");
await page.goto(`${base}/colleges/compare?ids=iit-madras,iit-bombay`, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await page.screenshot({ path: shot("colleges-compare-v7-phase08-live") });
console.log("saved colleges-compare-v7-phase08-live");
await page.goto(`${base}/login`, { waitUntil: "networkidle" });
await page.getByLabel("Email").fill(email);
await page.getByLabel("Password").fill(password);
await page.getByRole("button", { name: /Sign in/ }).click();
await page.waitForURL(/\/dashboard/, { timeout: 30000 });
await page.goto(`${base}/community`, { waitUntil: "networkidle" });
await page.getByRole("heading", { level: 1 }).waitFor();
await page.waitForTimeout(1200);
await page.screenshot({ path: shot("community-desktop-v7-phase08-live") });
console.log("saved community-desktop-v7-phase08-live");
await page.goto(`${base}/community/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.screenshot({ path: shot("community-submit-v7-phase08-live") });
console.log("saved community-submit-v7-phase08-live");
const mobile = await context.newPage();
await mobile.setViewportSize({ width: 412, height: 915 });
await mobile.goto(`${base}/colleges`, { waitUntil: "networkidle" });
await mobile.waitForTimeout(1000);
await mobile.screenshot({ path: shot("colleges-mobile-v7-phase08-live") });
console.log("saved colleges-mobile-v7-phase08-live");
await browser.close();
await client.from("student_profiles").delete().eq("user_id", data.user.id);
await client.auth.signOut();
console.log("done");
