/**
 * POST /api/v1/ai/chat — conversational modes (mentor/study/programming/
 * aiml) with persistence in mentor_sessions + mentor_messages.
 *
 * Order matters: the AI call runs BEFORE persisting, so a provider
 * failure never leaves a dangling user message or empty session. History
 * sent to the provider is the last 20 stored messages. Session insert
 * tries the Phase 07 `mode` column first and falls back without it, so
 * chat works before migration 0006 is applied.
 */
import { followUpsFor } from "@/lib/ai/demo";
import { aiErrorResponse, parseJsonBody, requireApiUser } from "@/lib/ai/api-auth";
import { runAiFeature } from "@/lib/ai/service";
import { AiError, isChatMode } from "@/lib/ai/types";
import type { AiChatMessage, ChatMode } from "@/lib/ai/types";
import { chatRequestSchema, zodFieldErrors } from "@/lib/ai/validation";

export const dynamic = "force-dynamic";

interface SessionRow {
  id: string;
  user_id: string;
  title: string;
  mode?: string | null;
  created_at: string;
  updated_at: string;
}

export async function POST(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const parsed = chatRequestSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      throw new AiError("validation", undefined, zodFieldErrors(parsed.error));
    }
    const { message, conversationId } = parsed.data;
    let mode: ChatMode = parsed.data.mode;
    let session: SessionRow | null = null;
    let history: AiChatMessage[] = [];

    if (conversationId) {
      const { data } = await supabase
        .from("mentor_sessions")
        .select("*")
        .eq("id", conversationId)
        .eq("user_id", userId)
        .maybeSingle<SessionRow>();
      if (!data) throw new AiError("not_found");
      session = data;
      if (isChatMode(data.mode)) mode = data.mode;
      const { data: rows } = await supabase
        .from("mentor_messages")
        .select("role, content")
        .eq("session_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(20);
      history = (rows ?? [])
        .reverse()
        .filter((row) => row.role === "user" || row.role === "assistant")
        .map((row) => ({
          role: row.role as "user" | "assistant",
          content: String(row.content).slice(0, 4000),
        }));
    }

    const result = await runAiFeature({
      supabase,
      userId,
      feature: mode,
      input: { message },
      history,
    });

    // Persist conversation + both messages (best effort: the answer is
    // returned even if storage hiccups, with conversationId null).
    let savedConversationId: string | null = session?.id ?? null;
    let persistenceWarning: string | undefined;
    try {
      if (!session) {
        const title = message.replace(/\s+/g, " ").trim().slice(0, 60) || "New conversation";
        let inserted = await supabase
          .from("mentor_sessions")
          .insert({ user_id: userId, title, mode })
          .select("*")
          .maybeSingle<SessionRow>();
        if (inserted.error) {
          // Pre-0006 schema has no mode column — retry without it.
          inserted = await supabase
            .from("mentor_sessions")
            .insert({ user_id: userId, title })
            .select("*")
            .maybeSingle<SessionRow>();
        }
        if (inserted.error || !inserted.data) throw new Error(inserted.error?.message ?? "insert failed");
        session = inserted.data;
        savedConversationId = session.id;
      }
      const { error: messagesError } = await supabase.from("mentor_messages").insert([
        { session_id: session.id, role: "user", content: message },
        { session_id: session.id, role: "assistant", content: result.content.slice(0, 20_000) },
      ]);
      if (messagesError) throw new Error(messagesError.message);
      await supabase
        .from("mentor_sessions")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", session.id)
        .eq("user_id", userId);
    } catch (error) {
      console.warn(
        `[ai] conversation persistence failed: ${error instanceof Error ? error.message : "unknown"}`,
      );
      persistenceWarning = "Answer generated, but saving the conversation failed. It may not appear in history.";
      if (!conversationId) savedConversationId = null;
    }

    return Response.json({
      conversationId: savedConversationId,
      mode,
      message: { role: "assistant", content: result.content },
      demo: result.demo,
      provider: result.provider,
      model: result.model,
      followUps: followUpsFor(mode),
      usage: result.usage,
      ...(persistenceWarning ? { warning: persistenceWarning } : {}),
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
