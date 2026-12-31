import { requireUuid } from "@/lib/phase08/server";
/**
 * GET / DELETE /api/v1/interviews/[id] — one own session + its answers.
 * Ownership enforced twice (RLS + explicit user_id filter); another
 * student's id returns 404, never an existence leak. Answers cascade
 * on session delete (FK on delete cascade).
 */
import { aiErrorResponse, requireApiUser } from "@/lib/ai/api-auth";
import { AiError } from "@/lib/ai/types";
import { SCORE_LABEL } from "@/lib/phase09/interview";

export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function ownSession(request: Request, id: string) {
  const { supabase, userId } = await requireApiUser(request);
  if (!UUID_RE.test(id)) {
    throw new AiError("not_found", "That interview session was not found.");
  }
  const { data: session, error } = await supabase
    .from("interview_sessions")
    .select(
      "id, mode, target_role, topic, difficulty, status, report, started_at, completed_at",
    )
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.error(`[interviews] load session: ${error.message}`);
    throw new AiError("provider_unavailable", "Interview data could not be loaded. Please try again.");
  }
  if (!session) {
    throw new AiError("not_found", "That interview session was not found.");
  }
  return { supabase, userId, session };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    requireUuid(id, "Session");
    const { supabase, session } = await ownSession(request, id);
    const { data: answers, error } = await supabase
      .from("interview_answers")
      .select("id, session_id, question_text, answer_text, feedback, score, created_at")
      .eq("session_id", id)
      .order("created_at", { ascending: true });
    if (error) {
      console.error(`[interviews] load answers: ${error.message}`);
      throw new AiError("provider_unavailable", "Interview data could not be loaded. Please try again.");
    }
    const rows = answers ?? [];
    const answered = rows.filter((row) => row.answer_text != null);
    const scores = answered
      .map((row) => (row.score == null ? null : Number(row.score)))
      .filter((score): score is number => score != null && Number.isFinite(score));

    return Response.json({
      session: {
        id: session.id,
        mode: session.mode,
        targetRole: session.target_role,
        topic: session.topic,
        difficulty: session.difficulty,
        status: session.status,
        report: session.report ?? null,
        startedAt: session.started_at,
        completedAt: session.completed_at,
      },
      questions: rows.map((row) => ({
        id: row.id,
        sessionId: row.session_id,
        questionText: row.question_text,
        answerText: row.answer_text,
        feedback: row.feedback ?? null,
        score: row.score == null ? null : Number(row.score),
        createdAt: row.created_at,
      })),
      summary: {
        totalQuestions: rows.length,
        answeredCount: answered.length,
        averageScore: scores.length
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : null,
      },
      label: SCORE_LABEL,
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    requireUuid(id, "Session");
    const { supabase, userId } = await ownSession(request, id);
    const { error } = await supabase
      .from("interview_sessions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) {
      console.error(`[interviews] delete session: ${error.message}`);
      throw new AiError("provider_unavailable", "That session could not be deleted. Please try again.");
    }
    return Response.json({ deleted: true, id });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
