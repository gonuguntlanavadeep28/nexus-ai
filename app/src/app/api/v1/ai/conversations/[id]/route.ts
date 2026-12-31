import { requireUuid } from "@/lib/phase08/server";
/**
 * GET /api/v1/ai/conversations/[id] — one own conversation + messages.
 * Ownership is enforced twice: RLS and the explicit user_id filter.
 * Another student's id returns 404 (no existence leak).
 */
import { aiErrorResponse, requireApiUser } from "@/lib/ai/api-auth";
import { AiError, isChatMode } from "@/lib/ai/types";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const { id } = await params;
    requireUuid(id, "Conversation");
    const { data: session } = await supabase
      .from("mentor_sessions")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (!session) throw new AiError("not_found");
    const { data: messages, error } = await supabase
      .from("mentor_messages")
      .select("id, role, content, created_at")
      .eq("session_id", id)
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) throw error;
    return Response.json({
      conversation: {
        id: session.id,
        title: session.title,
        mode: isChatMode(session.mode) ? session.mode : "mentor",
        createdAt: session.created_at,
        updatedAt: session.updated_at,
      },
      messages: (messages ?? []).map((row) => ({
        id: row.id,
        role: row.role,
        content: row.content,
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
