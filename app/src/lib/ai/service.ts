/**
 * AI service layer: burst rate limit -> daily quota (Asia/Kolkata) ->
 * provider call -> output validation -> metering of every attempt.
 *
 * Quota policy (SYSTEM_ARCHITECTURE.md §3): only successful generations
 * count against the daily limit; failed / quota-rejected attempts are
 * still metered. Metering writes go through the security-definer RPC
 * public.record_ai_usage (migration 0006) because ai_usage_events has no
 * client insert policy. Until 0006 is applied, metering degrades
 * gracefully: RPC -> direct insert -> log + continue. Features keep
 * working; the quota counter simply cannot advance until 0006 lands
 * (documented in docs/AI_SETUP.md). The in-memory burst limiter still
 * protects the endpoint in that window.
 *
 * Burst limiter caveat: in-memory per server instance. On serverless
 * (multiple instances / cold starts) it is approximate — the Postgres
 * daily quota is the hard limit. Documented upgrade path: Postgres
 * counters if traffic grows.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveAiProvider } from "./config";
import { buildPrompt } from "./prompts";
import { AiError, EMPTY_PROFILE } from "./types";
import type {
  AiChatMessage,
  AiFeature,
  AiFeatureInput,
  ProfileContext,
} from "./types";

export const MAX_OUTPUT_CHARS = 16_000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // Asia/Kolkata = UTC+05:30, no DST.

/** Start of the current Asia/Kolkata calendar day, as a UTC instant. */
export function istDayStart(now: Date = new Date()): Date {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const startIstAsUtc = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  return new Date(startIstAsUtc - IST_OFFSET_MS);
}

/** Next Asia/Kolkata midnight (quota reset), as a UTC instant. */
export function istQuotaReset(now: Date = new Date()): Date {
  return new Date(istDayStart(now).getTime() + 24 * 60 * 60 * 1000);
}

/**
 * Output validation: strip script/style blocks and raw HTML tags, cap
 * length, require non-empty. The UI additionally renders markdown-lite
 * with React text nodes only (no dangerouslySetInnerHTML), so AI text
 * can never inject markup.
 */
export function sanitizeAiOutput(raw: string): string {
  const cleaned = raw
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
  if (!cleaned) throw new AiError("invalid_output");
  return cleaned.length > MAX_OUTPUT_CHARS
    ? `${cleaned.slice(0, MAX_OUTPUT_CHARS)}\n\n…(response truncated)`
    : cleaned;
}

/** Sliding-window per-user burst limiter (see serverless caveat above). */
export class BurstRateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly windowMs = 60_000) {}

  /** Returns true when the request is allowed (and records it). */
  allow(userId: string, limitPerMinute: number, now: number = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(userId) ?? []).filter((t) => t > cutoff);
    if (recent.length >= limitPerMinute) {
      this.hits.set(userId, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(userId, recent);
    return true;
  }
}

const globalForAi = globalThis as typeof globalThis & {
  __nexusAiRateLimiter?: BurstRateLimiter;
};
const rateLimiter = (globalForAi.__nexusAiRateLimiter ??= new BurstRateLimiter());

export interface AiUsageSnapshot {
  mode: "demo" | "live";
  provider: string;
  model: string;
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string;
  /** False when the usage table could not be read (pre-0006 grants etc.). */
  meteringAvailable: boolean;
}

interface StudentProfileLite {
  education_level: string | null;
  degree: string | null;
  branch: string | null;
  college_name: string | null;
  state: string | null;
  graduation_year: number | null;
  ssc_percentage: number | null;
  intermediate_percentage: number | null;
  marks_value: number | null;
  marks_unit: string | null;
  skills: string[] | null;
  interests: string[] | null;
  preferred_roles: string[] | null;
  career_goal: string | null;
  weekly_hours: number | null;
}

/** Own profile only: RLS + explicit user_id filter, session id upstream. */
export async function fetchProfileContext(
  supabase: SupabaseClient,
  userId: string,
): Promise<ProfileContext> {
  const [{ data: profile }, { data: student }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
    supabase.from("student_profiles").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  if (!profile && !student) return { ...EMPTY_PROFILE };
  const s = (student ?? {}) as Partial<StudentProfileLite>;
  const marksParts: string[] = [];
  if (s.marks_value != null)
    marksParts.push(s.marks_unit === "cgpa" ? `${s.marks_value} CGPA` : `${s.marks_value}%`);
  if (s.ssc_percentage != null) marksParts.push(`SSC ${s.ssc_percentage}%`);
  if (s.intermediate_percentage != null)
    marksParts.push(`Intermediate ${s.intermediate_percentage}%`);
  return {
    name: (profile as { display_name?: string } | null)?.display_name ?? null,
    educationLevel: s.education_level ?? null,
    degree: s.degree ?? null,
    branch: s.branch ?? null,
    college: s.college_name ?? null,
    state: s.state ?? null,
    graduationYear: s.graduation_year ?? null,
    marks: marksParts.length ? marksParts.join("; ") : null,
    skills: s.skills ?? [],
    interests: s.interests ?? [],
    preferredRoles: s.preferred_roles ?? [],
    careerGoal: s.career_goal ?? null,
    weeklyHours: s.weekly_hours ?? null,
  };
}

export async function getUsageToday(
  supabase: SupabaseClient,
  userId: string,
): Promise<AiUsageSnapshot> {
  const { config } = resolveAiProvider();
  const { count, error } = await supabase
    .from("ai_usage_events")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "success")
    .gte("created_at", istDayStart().toISOString());
  const used = error ? 0 : (count ?? 0);
  if (error) {
    console.warn(`[ai] usage count unavailable (migration 0006 applied?): ${error.message}`);
  }
  return {
    mode: config.mode,
    provider: config.providerName,
    model: config.model,
    used,
    limit: config.dailyLimit,
    remaining: Math.max(0, config.dailyLimit - used),
    resetsAt: istQuotaReset().toISOString(),
    meteringAvailable: !error,
  };
}

interface UsageEvent {
  feature: AiFeature;
  provider: string;
  model: string;
  promptTokens: number | null;
  completionTokens: number | null;
  status: "success" | "failed" | "quota_rejected";
  latencyMs: number | null;
  errorCode: string | null;
}

/**
 * Meter one attempt. RPC first (0006), then direct insert (only works if
 * policies ever allow it), then log + continue. Never throws: metering
 * failure must not break the student's feature.
 */
export async function recordUsage(
  supabase: SupabaseClient,
  userId: string,
  event: UsageEvent,
): Promise<boolean> {
  const { error: rpcError } = await supabase.rpc("record_ai_usage", {
    p_feature: event.feature,
    p_provider: event.provider,
    p_model: event.model,
    p_prompt_tokens: event.promptTokens,
    p_completion_tokens: event.completionTokens,
    p_status: event.status,
    p_latency_ms: event.latencyMs,
    p_error_code: event.errorCode,
  });
  if (!rpcError) return true;

  const baseRow = {
    user_id: userId,
    feature: event.feature,
    provider: event.provider,
    model: event.model,
    prompt_tokens: event.promptTokens,
    completion_tokens: event.completionTokens,
    status: event.status,
    latency_ms: event.latencyMs,
  };
  const withCode = await supabase
    .from("ai_usage_events")
    .insert({ ...baseRow, error_code: event.errorCode });
  if (!withCode.error) return true;
  const withoutCode = await supabase.from("ai_usage_events").insert(baseRow);
  if (!withoutCode.error) return true;

  console.warn(
    `[ai] usage metering unavailable (apply migration 0006_phase07_ai_engine.sql): rpc=${rpcError.message}`,
  );
  return false;
}

export interface RunAiResult {
  content: string;
  demo: boolean;
  provider: string;
  model: string;
  usage: AiUsageSnapshot & { meteringRecorded: boolean };
}

export async function runAiFeature(args: {
  supabase: SupabaseClient;
  userId: string;
  feature: AiFeature;
  input: AiFeatureInput;
  history?: AiChatMessage[];
}): Promise<RunAiResult> {
  const { supabase, userId, feature, input, history = [] } = args;
  const { provider, config } = resolveAiProvider();
  const started = Date.now();

  const meter = (status: UsageEvent["status"], errorCode: string | null, extra?: Partial<UsageEvent>) =>
    recordUsage(supabase, userId, {
      feature,
      provider: provider.name,
      model: provider.model,
      promptTokens: null,
      completionTokens: null,
      status,
      latencyMs: Date.now() - started,
      errorCode,
      ...extra,
    });

  if (!rateLimiter.allow(userId, config.rateLimitPerMinute)) {
    await meter("failed", "rate_limited");
    throw new AiError("rate_limited");
  }

  const usageBefore = await getUsageToday(supabase, userId);
  // Fail closed in live mode: if metering is unavailable we cannot enforce
  // the cost cap, so do not spend provider quota. Demo mode stays available.
  if (!usageBefore.meteringAvailable && usageBefore.mode === "live") {
    throw new AiError("provider_unavailable", "AI usage tracking is unavailable right now. Please try again shortly.");
  }
  if (usageBefore.used >= config.dailyLimit) {
    await meter("quota_rejected", "quota_exceeded");
    throw new AiError("quota_exceeded");
  }

  const profile = await fetchProfileContext(supabase, userId);
  const messages = buildPrompt({ feature, profile, input, history });

  try {
    const result = await provider.complete({ feature, messages, profile, input });
    const content = sanitizeAiOutput(result.content);
    const recorded = await meter("success", null, {
      provider: result.provider,
      model: result.model,
      promptTokens: result.promptTokens,
      completionTokens: result.completionTokens,
      latencyMs: result.latencyMs,
    });
    const used = recorded ? usageBefore.used + 1 : usageBefore.used;
    return {
      content,
      demo: result.demo,
      provider: result.provider,
      model: result.model,
      usage: {
        ...usageBefore,
        used,
        remaining: Math.max(0, config.dailyLimit - used),
        meteringRecorded: recorded,
      },
    };
  } catch (error) {
    const aiError =
      error instanceof AiError ? error : new AiError("provider_unavailable");
    await meter("failed", aiError.code);
    throw aiError;
  }
}
