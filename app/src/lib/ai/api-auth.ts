/**
 * API-route authentication for /api/v1/ai/*.
 *
 * Two credential shapes, same authority (the Supabase session JWT):
 * 1. Browser: SSR session cookie (the app UI).
 * 2. API clients/tests: `Authorization: Bearer <access_token>` — validated
 *    with supabase.auth.getUser(token), and every query then runs with
 *    that user's JWT so RLS decides row access exactly as in the browser.
 * Client-sent user ids are never read anywhere in these routes.
 */
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured, supabaseAnonKey } from "@/lib/env";
import { createClient as createCookieClient } from "@/lib/supabase/server";
import { AiError } from "./types";

export interface ApiContext {
  supabase: SupabaseClient;
  userId: string;
  email: string | null;
}

export async function requireApiUser(request: Request): Promise<ApiContext> {
  if (!isSupabaseConfigured) {
    throw new AiError(
      "provider_unavailable",
      "Accounts are not connected yet, so AI features cannot run. Connect Supabase first (docs/SUPABASE_SETUP.md).",
    );
  }

  const authorization = request.headers.get("authorization");
  if (authorization?.toLowerCase().startsWith("bearer ")) {
    const token = authorization.slice(7).trim();
    if (!token) throw new AiError("unauthorized");
    const supabase = createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL!, supabaseAnonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) throw new AiError("unauthorized");
    const { data: prof } = await supabase.from("profiles").select("status").eq("id", user.id).maybeSingle();
    if (prof?.status === "suspended") throw new AiError("unauthorized", "This account is suspended.");
    return { supabase, userId: user.id, email: user.email ?? null };
  }

  const supabase = await createCookieClient();
  if (!supabase) throw new AiError("provider_unavailable");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new AiError("unauthorized");
  const { data: prof } = await supabase.from("profiles").select("status").eq("id", user.id).maybeSingle();
  if (prof?.status === "suspended") throw new AiError("unauthorized", "This account is suspended.");
  return { supabase, userId: user.id, email: user.email ?? null };
}

/** Uniform JSON error body: { error: { code, message, fields? } }. */
export function aiErrorResponse(error: unknown): Response {
  if (error instanceof AiError) {
    return Response.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.fields ? { fields: error.fields } : {}),
        },
      },
      { status: error.httpStatus },
    );
  }
  console.error("[ai] unexpected API error:", error instanceof Error ? error.message : error);
  return Response.json(
    { error: { code: "provider_unavailable", message: "Something went wrong. Please try again." } },
    { status: 500 },
  );
}

const MAX_JSON_BYTES = 256 * 1024;
export async function parseJsonBody(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_JSON_BYTES) throw new AiError("validation", "Request body is too large.");
  const text = await request.text();
  if (text.length > MAX_JSON_BYTES) throw new AiError("validation", "Request body is too large.");
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError("validation", "Request body must be valid JSON.");
  }
}
