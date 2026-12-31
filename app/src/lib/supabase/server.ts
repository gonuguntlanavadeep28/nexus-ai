import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { env, isSupabaseConfigured, supabaseAnonKey } from "@/lib/env";

/**
 * Server Supabase client bound to the request's auth cookies (session JWT).
 * Uses ONLY the anon/publishable key: every query runs as the signed-in
 * user and Postgres RLS decides row access. The service-role key is never
 * used in Phase 06 flows. Returns null when not configured.
 */
export async function createClient() {
  if (!isSupabaseConfigured) return null;
  const cookieStore = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL!, supabaseAnonKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component render: cookie writes are not
          // allowed there. The proxy (src/proxy.ts) refreshes the session
          // and writes cookies on every request, so this is safe to ignore.
        }
      },
    },
  });
}
