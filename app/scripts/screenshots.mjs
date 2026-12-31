/**
 * Captures desktop/tablet/mobile screenshots of landing + app shell from a
 * running production server (npm run start -- --port 3100).
 * Usage: node scripts/screenshots.mjs
 */
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync } from "node:fs";

const fallback =
  "/home/hatch/workspace/tools/video-skills/faceless-shorts-home/chrome-headless-shell/chrome-headless-shell";
const executablePath = existsSync(fallback) ? fallback : undefined;
const base = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3100";

mkdirSync(new URL("../screenshots", import.meta.url), { recursive: true });

const shots = [
  { name: "login-desktop-v4-phase06", path: "/login", width: 1600, height: 1000 },
  { name: "register-desktop-v4-phase06", path: "/register", width: 1600, height: 1000 },
  { name: "onboarding-desktop-v4-phase06", path: "/onboarding", width: 1600, height: 1000 },
  { name: "dashboard-desktop-v4-phase06", path: "/dashboard", width: 1600, height: 1000 },
  { name: "login-mobile-v4-phase06", path: "/login", width: 412, height: 915 },
  { name: "onboarding-mobile-v4-phase06", path: "/onboarding", width: 412, height: 915 },
];

const browser = await chromium.launch(executablePath ? { executablePath } : {});
for (const shot of shots) {
  const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
  await page.goto(`${base}${shot.path}`, { waitUntil: "networkidle" });
  await page.locator("h1").first().waitFor({ state: "attached" });
  await page.waitForTimeout(1200); // let reveals settle
  const hash = shot.path.split("#")[1];
  if (hash) {
    await page.evaluate((id) => document.getElementById(id)?.scrollIntoView(), hash);
    await page.waitForTimeout(900);
  }
  if (shot.scrollBottom) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(900);
  }
  await page.screenshot({
    path: new URL(`../screenshots/${shot.name}.png`, import.meta.url).pathname,
  });
  console.log(`saved screenshots/${shot.name}.png`);
  await page.close();
}
await browser.close();
