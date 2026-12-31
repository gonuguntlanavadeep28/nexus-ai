/**
 * /api/v1/interviews — Phase 09 AI Interview Preparation.
 *
 * GET  own sessions (+ answers summary) and progress by topic.
 * POST { action: "start", topic, difficulty, targetRole?, count?, mode? }
 *      creates a session + question rows (live-AI questions when a
 *      provider is configured, curated bank otherwise / on AI failure).
 * POST { action: "answer", sessionId, answerId, answer }
 *      rubric-evaluates (deterministic core + live-AI narrative when
 *      available), persists feedback + score, completes the session with
 *      a report once every question is answered.
 *
 * Ownership: RLS + explicit user_id filter; client-sent user_id is
 * rejected by strict Zod schemas. No code is executed — coding-mode
 * answers are assessed as text only.
 */
import { z } from "zod";
import { aiErrorResponse, parseJsonBody, requireApiUser } from "@/lib/ai/api-auth";
import { resolveAiProvider } from "@/lib/ai/config";
import { runAiFeature } from "@/lib/ai/service";
import { AiError } from "@/lib/ai/types";
import { zodFieldErrors } from "@/lib/ai/validation";
import {
  AI_DIFFICULTY,
  INTERVIEW_DIFFICULTIES,
  INTERVIEW_MODES,
  INTERVIEW_TOPICS,
  MAX_ANSWER_CHARS,
  MAX_QUESTIONS_PER_SESSION,
  SCORE_LABEL,
  buildReport,
  deterministicNarrative,
  evaluateAnswerRubric,
  parseAiQuestions,
  pickBankQuestions,
  progressByTopic,
  type InterviewFeedback,
} from "@/lib/phase09/interview";

export const dynamic = "force-dynamic";

const startSchema = z.strictObject({
  action: z.literal("start"),
  topic: z.enum(INTERVIEW_TOPICS),
  difficulty: z.enum(INTERVIEW_DIFFICULTIES).default("medium"),
  targetRole: z.string().trim().min(1).max(120).optional(),
  count: z.number().int().min(1).max(MAX_QUESTIONS_PER_SESSION).default(5),
  mode: z.enum(INTERVIEW_MODES).default("practice"),
});

const answerSchema = z.strictObject({
  action: z.literal("answer"),
  sessionId: z.uuid(),
  answerId: z.uuid(),
  answer: z.string().trim().min(1).max(MAX_ANSWER_CHARS),
});

const postSchema = z.discriminatedUnion("action", [startSchema, answerSchema]);

interface SessionRow {
  id: string;
  user_id: string;
  mode: string;
  target_role: string | null;
  topic: string | null;
  difficulty: string | null;
  status: string;
  report: unknown;
  started_at: string;
  completed_at: string | null;
}

interface AnswerRow {
  id: string;
  session_id: string;
  question_id: string | null;
  question_text: string;
  answer_text: string | null;
  feedback: unknown;
  score: number | string | null;
  created_at: string;
}

const SESSION_COLUMNS =
  "id, user_id, mode, target_role, topic, difficulty, status, report, started_at, completed_at";
const ANSWER_COLUMNS =
  "id, session_id, question_id, question_text, answer_text, feedback, score, created_at";

function mapSession(row: SessionRow) {
  return {
    id: row.id,
    mode: row.mode,
    targetRole: row.target_role,
    topic: row.topic,
    difficulty: row.difficulty,
    status: row.status,
    report: row.report ?? null,
    startedAt: row.started_at,
    completedAt: row.completed_at,
  };
}

function mapAnswer(row: AnswerRow) {
  return {
    id: row.id,
    sessionId: row.session_id,
    questionText: row.question_text,
    answerText: row.answer_text,
    feedback: row.feedback ?? null,
    score: row.score == null ? null : Number(row.score),
    createdAt: row.created_at,
  };
}

function summarise(answers: AnswerRow[]) {
  const answered = answers.filter((a) => a.answer_text != null);
  const scores = answered
    .map((a) => (a.score == null ? null : Number(a.score)))
    .filter((s): s is number => s != null && Number.isFinite(s));
  return {
    totalQuestions: answers.length,
    answeredCount: answered.length,
    averageScore: scores.length
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : null,
  };
}

function dbError(context: string, error: { message: string }): AiError {
  console.error(`[interviews] ${context}: ${error.message}`);
  return new AiError(
    "provider_unavailable",
    "Interview data could not be saved or loaded. Please try again.",
  );
}

export async function GET(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const { data: sessions, error } = await supabase
      .from("interview_sessions")
      .select(SESSION_COLUMNS)
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(50);
    if (error) throw dbError("list sessions", error);

    const sessionRows = (sessions ?? []) as SessionRow[];
    let answerRows: AnswerRow[] = [];
    if (sessionRows.length) {
      const { data: answers, error: answersError } = await supabase
        .from("interview_answers")
        .select(ANSWER_COLUMNS)
        .in(
          "session_id",
          sessionRows.map((s) => s.id),
        )
        .order("created_at", { ascending: true });
      if (answersError) throw dbError("list answers", answersError);
      answerRows = (answers ?? []) as AnswerRow[];
    }

    return Response.json({
      sessions: sessionRows.map((session) => {
        const own = answerRows.filter((a) => a.session_id === session.id);
        return {
          ...mapSession(session),
          answers: own.map(mapAnswer),
          summary: summarise(own),
        };
      }),
      progressByTopic: progressByTopic(sessionRows, answerRows),
      topics: INTERVIEW_TOPICS,
      label: SCORE_LABEL,
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}

async function startSession(
  request: Request,
  input: z.infer<typeof startSchema>,
) {
  const { supabase, userId } = await requireApiUser(request);
  const { config } = resolveAiProvider();
  const live = config.mode === "live";

  // Questions: live AI first (parsed, topped up from the bank), else bank.
  const bank = pickBankQuestions(input.topic, input.difficulty, input.count);
  let questions = bank.map((item) => item.question);
  let source: "ai" | "bank" | "mixed" = "bank";
  if (live) {
    try {
      const result = await runAiFeature({
        supabase,
        userId,
        feature: "interview-questions",
        input: {
          topic: input.topic,
          targetRole: input.targetRole,
          difficulty: AI_DIFFICULTY[input.difficulty],
          count: input.count,
        },
      });
      const parsed = parseAiQuestions(result.content, input.count);
      if (parsed.length) {
        const topUp = questions.filter((text) => !parsed.includes(text));
        questions = [...parsed, ...topUp].slice(0, input.count);
        source = parsed.length >= input.count ? "ai" : "mixed";
      }
    } catch (error) {
      // AI failure must not block practice: fall back to the curated bank.
      console.warn(
        `[interviews] AI questions unavailable, using bank: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }
  }

  const { data: session, error: sessionError } = await supabase
    .from("interview_sessions")
    .insert({
      user_id: userId,
      mode: input.mode,
      target_role: input.targetRole ?? null,
      topic: input.topic,
      difficulty: input.difficulty,
      status: "in_progress",
    })
    .select(SESSION_COLUMNS)
    .single();
  if (sessionError || !session) throw dbError("create session", sessionError ?? { message: "no row" });
  const sessionRow = session as SessionRow;

  // Insert sequentially so created_at preserves question order.
  const answerRows: AnswerRow[] = [];
  for (const questionText of questions) {
    const { data: row, error: rowError } = await supabase
      .from("interview_answers")
      .insert({ session_id: sessionRow.id, question_text: questionText, answer_text: null })
      .select(ANSWER_COLUMNS)
      .single();
    if (rowError || !row) {
      await supabase
        .from("interview_sessions")
        .delete()
        .eq("id", sessionRow.id)
        .eq("user_id", userId);
      throw dbError("create question rows", rowError ?? { message: "no row" });
    }
    answerRows.push(row as AnswerRow);
  }

  return Response.json(
    {
      session: mapSession(sessionRow),
      questions: answerRows.map(mapAnswer),
      source,
      demo: !live,
      label: SCORE_LABEL,
    },
    { status: 201 },
  );
}

async function answerQuestion(
  request: Request,
  input: z.infer<typeof answerSchema>,
) {
  const { supabase, userId } = await requireApiUser(request);

  const { data: session, error: sessionError } = await supabase
    .from("interview_sessions")
    .select(SESSION_COLUMNS)
    .eq("id", input.sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (sessionError) throw dbError("load session", sessionError);
  if (!session) throw new AiError("not_found", "That interview session was not found.");
  const sessionRow = session as SessionRow;
  if (sessionRow.status !== "in_progress") {
    throw new AiError("validation", "This session is already finished. Start a new session to keep practising.");
  }

  const { data: answerRow, error: answerError } = await supabase
    .from("interview_answers")
    .select(ANSWER_COLUMNS)
    .eq("id", input.answerId)
    .eq("session_id", input.sessionId)
    .maybeSingle();
  if (answerError) throw dbError("load answer", answerError);
  if (!answerRow) throw new AiError("not_found", "That question was not found in this session.");
  const question = answerRow as AnswerRow;
  if (question.answer_text != null) {
    throw new AiError("validation", "This question has already been answered and scored.");
  }

  const rubric = evaluateAnswerRubric({
    topic: sessionRow.topic,
    question: question.question_text,
    answer: input.answer,
  });

  // Narrative: live AI when configured, deterministic rubric text otherwise
  // (and on any AI failure, so an answer is never lost).
  const { config } = resolveAiProvider();
  const live = config.mode === "live";
  let narrative = deterministicNarrative(rubric, sessionRow.topic);
  let narrativeSource: InterviewFeedback["narrativeSource"] = "deterministic";
  if (live) {
    try {
      const difficulty =
        sessionRow.difficulty === "easy" || sessionRow.difficulty === "hard"
          ? AI_DIFFICULTY[sessionRow.difficulty]
          : AI_DIFFICULTY.medium;
      const result = await runAiFeature({
        supabase,
        userId,
        feature: "interview-evaluate",
        input: {
          topic: sessionRow.topic ?? undefined,
          targetRole: sessionRow.target_role ?? undefined,
          difficulty,
          question: question.question_text,
          answer: input.answer,
        },
      });
      narrative = result.content;
      narrativeSource = "ai";
    } catch (error) {
      console.warn(
        `[interviews] AI narrative unavailable, using rubric text: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }
  }

  const feedback: InterviewFeedback = {
    criteria: rubric.criteria,
    overallScore: rubric.overallScore,
    strengths: rubric.strengths,
    improvements: rubric.improvements,
    modelPoints: rubric.modelPoints,
    narrative,
    narrativeSource,
    demo: !live,
    label: SCORE_LABEL,
    evaluatedAt: new Date().toISOString(),
  };

  const { data: updated, error: updateError } = await supabase
    .from("interview_answers")
    .update({ answer_text: input.answer, feedback, score: rubric.overallScore })
    .eq("id", input.answerId)
    .eq("session_id", input.sessionId)
    .select(ANSWER_COLUMNS)
    .single();
  if (updateError || !updated) throw dbError("save answer", updateError ?? { message: "no row" });

  const { data: allAnswers, error: allError } = await supabase
    .from("interview_answers")
    .select(ANSWER_COLUMNS)
    .eq("session_id", input.sessionId)
    .order("created_at", { ascending: true });
  if (allError) throw dbError("reload answers", allError);
  const rows = (allAnswers ?? []) as AnswerRow[];
  const summary = summarise(rows);

  let report = null;
  let finalSession = sessionRow;
  if (rows.length > 0 && summary.answeredCount === rows.length) {
    report = buildReport({
      topic: sessionRow.topic,
      difficulty: sessionRow.difficulty,
      answers: rows,
    });
    const { data: completed, error: completeError } = await supabase
      .from("interview_sessions")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        report,
      })
      .eq("id", input.sessionId)
      .eq("user_id", userId)
      .select(SESSION_COLUMNS)
      .single();
    if (completeError || !completed) throw dbError("complete session", completeError ?? { message: "no row" });
    finalSession = completed as SessionRow;
  }

  return Response.json({
    answer: mapAnswer(updated as AnswerRow),
    feedback,
    session: mapSession(finalSession),
    report,
    progress: summary,
    demo: !live,
    label: SCORE_LABEL,
  });
}

export async function POST(request: Request) {
  try {
    const parsed = postSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      throw new AiError("validation", undefined, zodFieldErrors(parsed.error));
    }
    return parsed.data.action === "start"
      ? await startSession(request, parsed.data)
      : await answerQuestion(request, parsed.data);
  } catch (error) {
    return aiErrorResponse(error);
  }
}
