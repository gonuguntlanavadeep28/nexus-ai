import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured, supabaseAnonKey } from "@/lib/env";
import { createClient as createCookieClient } from "@/lib/supabase/server";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string,
    public fields?: Record<string, string>) { super(message); }
}
export function errResponse(e: unknown): Response {
  if (e instanceof ApiError)
    return Response.json({ error: { code: e.code, message: e.message, fields: e.fields } }, { status: e.status });
  console.error(e);
  return Response.json({ error: { code: "internal", message: "Something went wrong." } }, { status: 500 });
}
const MAX_JSON_BYTES = 256 * 1024;
export async function parseBody(req: Request): Promise<unknown> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_JSON_BYTES)
    throw new ApiError(413, "too_large", "Request body is too large.");
  const text = await req.text();
  if (text.length > MAX_JSON_BYTES)
    throw new ApiError(413, "too_large", "Request body is too large.");
  try { return JSON.parse(text); } catch { throw new ApiError(400, "validation", "Invalid JSON body."); }
}

/** Client for guest or signed-in reads (cookie or Bearer JWT). RLS decides. */
export async function optionalClient(req: Request): Promise<{ supabase: SupabaseClient; userId: string | null }> {
  if (!isSupabaseConfigured) throw new ApiError(503, "not_configured", "Accounts are not connected yet.");
  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    const supabase = createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL!, supabaseAnonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: { user } } = await supabase.auth.getUser(token);
    return { supabase, userId: user?.id ?? null };
  }
  const supabase = await createCookieClient();
  if (!supabase) throw new ApiError(503, "not_configured", "Accounts are not connected yet.");
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}
export async function requireUser(req: Request) {
  const ctx = await optionalClient(req);
  if (!ctx.userId) throw new ApiError(401, "unauthorized", "Sign in required.");
  const { data: profile } = await ctx.supabase.from("profiles").select("status").eq("id", ctx.userId).maybeSingle();
  if (profile?.status === "suspended") throw new ApiError(403, "forbidden", "This account is suspended.");
  return { supabase: ctx.supabase, userId: ctx.userId };
}

/** DB-count posting limit for the current IST day. */
export async function enforceDailyLimit(supabase: SupabaseClient, table: string,
  column: string, userId: string, limit: number, label: string) {
  const start = new Date(); start.setUTCHours(0, 0, 0, 0);
  const { count } = await supabase.from(table).select("created_at", { count: "exact", head: true })
    .eq(column, userId).gte("created_at", start.toISOString());
  if ((count ?? 0) >= limit)
    throw new ApiError(429, "rate_limited", `Daily limit reached for ${label} (${limit}/day). Try again tomorrow.`);
}

export async function authorNames(supabase: SupabaseClient, ids: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (!ids.length) return map;
  const { data } = await supabase.from("public_profiles").select("id, display_name").in("id", [...new Set(ids)]);
  for (const r of data ?? []) map.set(r.id, r.display_name);
  return map;
}

export interface Eligibility { label: string; reasons: string[]; disclaimer: string }
/** Rule-based estimate only; never invents cutoffs. Uses verified min marks if present. */
export function eligibilityEstimate(
  student: { marks_value: number | null; marks_unit: string | null; intermediate_percentage: number | null;
    branch: string | null; state: string | null } | null,
  college: { state: string; type: string },
  courses: { name: string; branch?: string | null; min_marks_percent: number | null; eligibility: string | null }[],
): Eligibility {
  const disclaimer = "Estimate only — not an admission guarantee. Always check the official admission notice.";
  if (!student) return { label: "Sign in and complete onboarding for an estimate", reasons: [], disclaimer };
  const reasons: string[] = [];
  const marks = student.intermediate_percentage ??
    (student.marks_unit === "percent" ? student.marks_value :
     student.marks_unit === "cgpa" && student.marks_value != null ? student.marks_value * 9.5 : null);
  const verifiedMins = courses.map((c) => c.min_marks_percent).filter((v): v is number => v != null);
  if (marks != null && verifiedMins.length) {
    const min = Math.min(...verifiedMins);
    reasons.push(marks >= min
      ? `Your marks (~${Math.round(marks)}%) meet the verified minimum (${min}%) on a listed programme.`
      : `Your marks (~${Math.round(marks)}%) are below the verified minimum (${min}%) on listed programmes.`);
  } else if (marks != null) {
    reasons.push("No verified minimum-marks requirement is stored for this college, so marks cannot be compared.");
  }
  if (student.branch) {
    const match = courses.some((c) => (c.branch ?? c.name).toLowerCase().includes(student.branch!.toLowerCase().split(" ")[0] ?? ""));
    reasons.push(match ? `A listed programme matches your branch interest (${student.branch}).`
      : `No listed programme clearly matches your branch (${student.branch}) in verified data.`);
  }
  if (student.state) reasons.push(student.state === college.state
    ? "This college is in your home state (state quota rules, if any, are on the official notice)."
    : "This college is outside your home state; check domicile/quota rules on the official notice.");
  if (["iit", "nit", "iiit"].includes(college.type))
    reasons.push("Admission is through national entrance counselling (e.g. JEE/JoSAA) — rank, not marks alone, decides.");
  const label = verifiedMins.length && marks != null
    ? (marks >= Math.min(...verifiedMins) ? "Possibly eligible (estimate)" : "Below verified minimum (estimate)")
    : "Cannot estimate from verified data";
  return { label, reasons, disclaimer };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Reject malformed ids before they reach Postgres (avoids 500s on bad input). */
export function requireUuid(id: string, label = "Resource"): string {
  if (!UUID_RE.test(id)) throw new ApiError(404, "not_found", `${label} not found.`);
  return id;
}
