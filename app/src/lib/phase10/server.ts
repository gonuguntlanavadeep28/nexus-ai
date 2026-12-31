import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError, requireUser } from "@/lib/phase08/server";

/**
 * Phase 10 server helpers. Admin authorisation is ALWAYS resolved from the
 * profiles table using the session user id — a role sent by the browser is
 * never read, let alone trusted. RLS is_admin() is the data-layer backstop.
 */
export async function requireAdmin(req: Request) {
  const ctx = await requireUser(req);
  const { data } = await ctx.supabase
    .from("profiles")
    .select("role, status")
    .eq("id", ctx.userId)
    .maybeSingle();
  if (data?.role !== "admin" || data?.status !== "active")
    throw new ApiError(403, "forbidden", "Admins only.");
  return ctx;
}

export async function isAdminUser(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", userId)
    .maybeSingle();
  return data?.role === "admin" && data?.status === "active";
}

/** Append-only audit log for every important admin action. */
export async function audit(
  supabase: SupabaseClient,
  adminId: string,
  action: string,
  targetType: string,
  targetId: string,
  metadata: Record<string, unknown> = {},
  reason?: string | null,
) {
  const { error } = await supabase.from("moderation_actions").insert({
    admin_id: adminId,
    action,
    target_type: targetType,
    target_id: targetId,
    reason: reason?.slice(0, 300) ?? null,
    metadata,
  });
  // Pre-0009 the metadata column may not exist; retry without it so the
  // action is still logged rather than silently lost.
  if (error && /metadata/i.test(error.message)) {
    await supabase.from("moderation_actions").insert({
      admin_id: adminId,
      action,
      target_type: targetType,
      target_id: targetId,
      reason: reason?.slice(0, 300) ?? null,
    });
  }
}

/** Honest degradation before migration 0009 is applied. */
export function migrationPending(error: { message: string; code?: string }): boolean {
  return /permission denied|does not exist|schema cache|column .* (category|post_type|parent_comment_id|actor_id|dedupe_key)/i.test(
    error.message,
  );
}
export function throwDb(error: { message: string; code?: string }): never {
  if (migrationPending(error))
    throw new ApiError(
      503,
      "migration_pending",
      "Phase 10 database setup is pending. Apply docs/phase10-setup.sql in the Supabase SQL editor.",
    );
  throw error;
}

/** Counts of likes/comments/saves for a set of targets, computed live. */
export async function targetCounts(
  supabase: SupabaseClient,
  table: "likes" | "saves",
  targetType: string,
  ids: string[],
  userId: string | null,
): Promise<Map<string, { count: number; mine: boolean }>> {
  const map = new Map<string, { count: number; mine: boolean }>();
  if (!ids.length) return map;
  const { data } = await supabase
    .from(table)
    .select("target_id, user_id")
    .eq("target_type", targetType)
    .in("target_id", ids);
  for (const row of data ?? []) {
    const cur = map.get(row.target_id) ?? { count: 0, mine: false };
    cur.count += 1;
    if (userId && row.user_id === userId) cur.mine = true;
    map.set(row.target_id, cur);
  }
  return map;
}
