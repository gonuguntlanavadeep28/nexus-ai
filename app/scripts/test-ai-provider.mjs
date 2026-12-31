/**
 * NEXUS AI — Phase 07 AI core unit tests (no network, no Supabase).
 *
 * Compiles the dependency-free src/lib/ai core with plain tsc to a temp
 * dir, then tests: demo determinism + labelling for all 10 features,
 * prompt guardrails, OpenAI-compatible provider against a local mock
 * server (success, 429-retry, 5xx-retry-then-fail, timeout, invalid
 * JSON, empty content), config factory (demo default / live / partial /
 * localhost no-key), output sanitisation, burst limiter, IST quota day.
 *
 * Usage: node scripts/test-ai-provider.mjs
 */
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const appDir = new URL("..", import.meta.url).pathname;
const outDir = mkdtempSync(join(tmpdir(), "nexus-ai-core-"));

let failures = 0;
function check(name, condition, detail = "") {
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!condition) failures += 1;
}

try {
  execFileSync(
    join(appDir, "node_modules/.bin/tsc"),
    [
      "src/lib/ai/types.ts",
      "src/lib/ai/demo.ts",
      "src/lib/ai/openai-compatible.ts",
      "src/lib/ai/prompts.ts",
      "src/lib/ai/config.ts",
      "src/lib/ai/service.ts",
      "--outDir", outDir,
      "--module", "commonjs",
      "--target", "es2022",
      "--moduleResolution", "node",
      "--strict",
      "--skipLibCheck",
      "--esModuleInterop",
    ],
    { cwd: appDir, stdio: "pipe" },
  );
} catch (error) {
  console.error("tsc compile of src/lib/ai failed:\n", error.stdout?.toString() ?? error.message);
  process.exit(1);
}

const require = createRequire(import.meta.url);
const { DemoProvider } = require(join(outDir, "demo.js"));
const { OpenAICompatibleProvider } = require(join(outDir, "openai-compatible.js"));
const { buildPrompt } = require(join(outDir, "prompts.js"));
const { resolveAiProvider } = require(join(outDir, "config.js"));
const { sanitizeAiOutput, BurstRateLimiter, istDayStart, istQuotaReset } = require(
  join(outDir, "service.js"),
);
const { AI_FEATURES, AiError } = require(join(outDir, "types.js"));

const profile = {
  name: "Asha Verma",
  educationLevel: "btech",
  degree: "B.Tech",
  branch: "CSE",
  college: "Test Institute",
  state: "Telangana",
  graduationYear: 2028,
  marks: "8.4 CGPA",
  skills: ["Python", "React"],
  interests: ["Web development"],
  preferredRoles: ["Frontend Developer"],
  careerGoal: "Placement-ready frontend developer",
  weeklyHours: 8,
};

const sampleInput = {
  message: "How do I prepare for placements?",
  topic: "React",
  targetRole: "Frontend Developer",
  difficulty: "intermediate",
  count: 3,
  question: "Tell me about a project you built.",
  answer: "I built a study planner with React for 40 students. First I designed the data model, then the UI, and finally tested it. I learned state management.",
  resumeText: "Asha Verma\nEducation: B.Tech CSE 2028\nSkills: Python, React\nProjects:\n- Built a study planner used by 40 students\nExperience: Web dev intern\nAchievements: Hackathon finalist",
  goal: "Placement-ready frontend developer",
  weeklyHours: 8,
};

async function main() {
  // --- Demo provider: all 10 features, labelled, deterministic, personalised
  const demo = new DemoProvider();
  for (const feature of AI_FEATURES) {
    const request = { feature, messages: [], profile, input: sampleInput };
    const first = await demo.complete(request);
    const second = await demo.complete(request);
    check(
      `demo ${feature}: labelled + deterministic + personalised`,
      first.demo === true &&
        first.content.includes("Demo mode") &&
        first.content === second.content &&
        (first.content.includes("Asha") || first.content.includes("Frontend Developer")),
    );
  }

  // --- Prompt guardrails
  const messages = buildPrompt({ feature: "mentor", profile, input: sampleInput });
  const system = messages[0].content;
  check(
    "prompt guardrails present (no invented stats/fees/URLs, facts vs suggestions)",
    system.includes("NEVER invent college statistics") &&
      system.includes("Never fabricate URLs") &&
      system.includes("Facts from your profile") &&
      system.includes("Indian"),
  );
  check(
    "prompt carries profile context + fenced student input (profile NOT in system prompt, Phase 11)",
    !system.includes("CSE") &&
      messages.slice(1).some((m) => m.content.includes("CSE") && m.content.includes("<student_input>")) &&
      messages.at(-1).content.includes("<student_input>") &&
      messages.at(-1).content.includes("placements"),
  );

  // --- Config factory
  check("config: no env => demo, limit 100", (() => {
    const { config } = resolveAiProvider({});
    return config.mode === "demo" && config.dailyLimit === 100;
  })());
  check("config: remote base+model without key => stays demo", (() => {
    const { config } = resolveAiProvider({
      AI_PROVIDER_BASE_URL: "https://api.example.com/v1",
      AI_PROVIDER_MODEL: "some-model",
    });
    return config.mode === "demo";
  })());
  check("config: localhost base+model, no key => live (Ollama)", (() => {
    const { config } = resolveAiProvider({
      AI_PROVIDER_BASE_URL: "http://localhost:11434/v1",
      AI_PROVIDER_MODEL: "llama3.1",
    });
    return config.mode === "live" && config.dailyLimit === 20;
  })());
  check("config: remote base+model+key => live, custom limit", (() => {
    const { config } = resolveAiProvider({
      AI_PROVIDER_BASE_URL: "https://api.example.com/v1",
      AI_PROVIDER_MODEL: "some-model",
      AI_PROVIDER_API_KEY: "test-key-not-real",
      AI_DAILY_LIMIT: "7",
    });
    return config.mode === "live" && config.dailyLimit === 7;
  })());

  // --- Output sanitisation
  check(
    "sanitize strips script/html, keeps markdown",
    sanitizeAiOutput("## Hi\n<script>alert(1)</script><b>bold</b> text") ===
      "## Hi\nbold text",
  );
  check("sanitize caps at 16000 chars", sanitizeAiOutput("x".repeat(20_000)).length <= 16_100);
  let emptyThrew = false;
  try {
    sanitizeAiOutput("   <script></script>  ");
  } catch (error) {
    emptyThrew = error instanceof AiError && error.code === "invalid_output";
  }
  check("sanitize empty output => invalid_output", emptyThrew);

  // --- Burst limiter + IST day
  const limiter = new BurstRateLimiter();
  const burstResults = Array.from({ length: 12 }, () => limiter.allow("u1", 10, 1_000_000));
  check(
    "burst limiter allows 10/min then blocks",
    burstResults.slice(0, 10).every(Boolean) && burstResults.slice(10).every((v) => !v),
  );
  check(
    "burst limiter window slides",
    limiter.allow("u1", 10, 1_000_000 + 61_000) === true,
  );
  // 2026-12-31T20:00:00Z = 2027-01-01 01:30 IST => IST day start 2026-12-31T18:30Z
  check(
    "IST day start / reset correct across UTC midnight",
    istDayStart(new Date("2026-12-31T20:00:00Z")).toISOString() === "2026-12-31T18:30:00.000Z" &&
      istQuotaReset(new Date("2026-12-31T20:00:00Z")).toISOString() === "2027-01-01T18:30:00.000Z",
  );

  // --- Live provider against a local mock server
  let mode = "ok";
  let requestCount = 0;
  let lastAuth = null;
  const server = createServer((req, res) => {
    requestCount += 1;
    lastAuth = req.headers.authorization ?? null;
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      if (mode === "slow") {
        setTimeout(() => {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ choices: [{ message: { content: "late" } }] }));
        }, 2_500);
        return;
      }
      if (mode === "429-then-ok" && requestCount === 1) {
        res.writeHead(429, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "slow down" }));
        return;
      }
      if (mode === "500") {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "boom" }));
        return;
      }
      if (mode === "invalid-json") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end("this is not json");
        return;
      }
      if (mode === "empty") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ choices: [{ message: { content: "  " } }] }));
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          model: "mock-model-1",
          choices: [{ message: { content: "## Mock answer\nHello from the mock provider." } }],
          usage: { prompt_tokens: 42, completion_tokens: 17 },
        }),
      );
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/v1`;
  const provider = new OpenAICompatibleProvider({
    baseUrl,
    model: "mock-model-1",
    apiKey: "test-key-not-real",
    providerName: "mock",
    timeoutMs: 1_000,
    sleepImpl: async () => {},
  });
  const request = { feature: "mentor", messages, profile, input: sampleInput };

  mode = "ok";
  requestCount = 0;
  const ok = await provider.complete(request);
  check(
    "provider success: content + usage tokens + auth header sent",
    ok.content.includes("Mock answer") &&
      ok.promptTokens === 42 &&
      ok.completionTokens === 17 &&
      ok.demo === false &&
      lastAuth === "Bearer test-key-not-real",
  );

  mode = "429-then-ok";
  requestCount = 0;
  const retried = await provider.complete(request);
  check("provider retries once on 429 then succeeds", retried.content.includes("Mock") && requestCount === 2);

  mode = "500";
  requestCount = 0;
  let code500 = null;
  try {
    await provider.complete(request);
  } catch (error) {
    code500 = error.code;
  }
  check("provider 5xx: one retry then provider_unavailable", code500 === "provider_unavailable" && requestCount === 2);

  mode = "invalid-json";
  let codeInvalid = null;
  try {
    await provider.complete(request);
  } catch (error) {
    codeInvalid = error.code;
  }
  check("provider invalid JSON => invalid_output", codeInvalid === "invalid_output");

  mode = "empty";
  let codeEmpty = null;
  try {
    await provider.complete(request);
  } catch (error) {
    codeEmpty = error.code;
  }
  check("provider empty content => invalid_output", codeEmpty === "invalid_output");

  mode = "slow";
  let codeTimeout = null;
  try {
    await provider.complete(request);
  } catch (error) {
    codeTimeout = error.code;
  }
  check("provider slow response => timeout", codeTimeout === "timeout");

  server.close();
  rmSync(outDir, { recursive: true, force: true });
  console.log(failures === 0 ? "\nALL AI CORE CHECKS PASSED" : `\n${failures} AI CORE CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("AI core test crashed:", error);
  rmSync(outDir, { recursive: true, force: true });
  process.exit(1);
});
