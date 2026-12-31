import { z } from "zod";

/**
 * Environment validation (Phase 06: Supabase Auth).
 * Supabase vars stay OPTIONAL so the app builds/runs with none set and
 * degrades honestly ("Accounts not connected yet"). The moment
 * NEXT_PUBLIC_SUPABASE_URL + an anon/publishable key are set, real auth
 * activates. The service-role key is server-only, never required by the
 * Phase 06 flows (anon key + RLS + user JWT everywhere), and must never be
 * imported into client components.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
  // Supabase renamed anon key -> publishable key; accept either name.
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
});

const parsed = publicSchema.safeParse({
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || undefined,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || undefined,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined,
});

if (!parsed.success) {
  throw new Error(`Invalid public environment variables: ${parsed.error.message}`);
}

export const env = parsed.data;

/** Publishable (RLS-governed) key under whichever name the project uses. */
export const supabaseAnonKey =
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** True only when real Supabase Auth can run. Never fake this. */
export const isSupabaseConfigured = Boolean(env.NEXT_PUBLIC_SUPABASE_URL && supabaseAnonKey);

export function serverEnv() {
  const schema = z.object({
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  });
  const result = schema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
  });
  if (!result.success) throw new Error("Invalid server environment variables");
  return result.data;
}
