/** GET /api/v1/ai/conversations — own mentor sessions, newest first. */
import { aiErrorResponse, requireApiUser } from "@/lib/ai/api-auth";
import { isChatMode } from "@/lib/ai/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const limitParam = Number.parseInt(new URL(request.url).searchParams.get("limit") ?? "50", 10);
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 50;
    const { data, error } = await supabase
      .from("mentor_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) {
      // Pre-0006 the authenticated role may lack table grants: history is
      // unavailable but chat itself works. Degrade, don't 500.
      console.warn(`[ai] conversations list unavailable (migration 0006 applied?): ${error.message}`);
      return Response.json({
        conversations: [],
        warning: "Conversation history needs migration 0006 (table grants). Chat answers still work.",
      });
    }
    return Response.json({
      conversations: (data ?? []).map((row) => ({
        id: row.id,
        title: row.title,
        mode: isChatMode(row.mode) ? row.mode : "mentor",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
