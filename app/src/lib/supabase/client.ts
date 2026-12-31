import { createBrowserClient } from "@supabase/ssr";
import { env, isSupabaseConfigured, supabaseAnonKey } from "@/lib/env";

/**
 * Browser Supabase client (anon/publishable key only — RLS governs every
 * row). Returns null when Supabase is not configured so callers degrade
 * honestly instead of pretending auth exists.
 */
export function createClient() {
  if (!isSupabaseConfigured) return null;
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL!, supabaseAnonKey!);
}
