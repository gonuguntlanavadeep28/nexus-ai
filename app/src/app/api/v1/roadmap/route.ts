/**
 * Career Roadmap API (Phase 09).
 *
 * GET    /api/v1/roadmap  -> active roadmap + milestones + progress + archived list
 * POST   /api/v1/roadmap  -> generate (archives the old active roadmap first)
 * DELETE /api/v1/roadmap  -> archive the active roadmap (idempotent)
 *
 * Auth: requireApiUser (session cookie or Bearer JWT); every query is
 * scoped to that user id AND governed by own-row RLS. Client-sent user_id
 * is rejected by strict Zod schemas.
 *
 * Generation: structured milestones always come from the deterministic
 * personalised generator (src/lib/phase09/roadmap.ts) so persisted,
 * trackable milestones are reliably shaped/paced. runAiFeature("roadmap")
 * still runs (quota + metering); with a live provider its narrative becomes
 * the roadmap summary, in demo mode the deterministic summary is used and
 * the roadmap is stored/labelled demo. Summary + demo flag + inputs live in
 * profile_snapshot jsonb (no summary column exists); weekly_hours /
 * experience_level columns (migration 0008) are written when present, with
 * a graceful retry if 0008 has not been applied yet.
 */
import { z } from "zod";
import { aiErrorResponse, parseJsonBody, requireApiUser } from "@/lib/ai/api-auth";
import { fetchProfileContext, runAiFeature } from "@/lib/ai/service";
import { AiError } from "@/lib/ai/types";
import { zodFieldErrors } from "@/lib/ai/validation";
import {
  computeProgress,
  EXPERIENCE_LEVELS,
  generateRoadmap,
  ROADMAP_DISCLAIMER,
  type ExperienceLevel,
  type MilestoneStatus,
  type MilestoneView,
  type RoadmapView,
} from "@/lib/phase09/roadmap";

export const dynamic = "force-dynamic";

const generateSchema = z.strictObject({
  goal: z.string().trim().min(1).max(500).optional(),
  targetRole: z.string().trim().min(1).max(120).optional(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
  weeklyHours: z.number().int().min(1).max(60).optional(),
});

interface RoadmapRow {
  id: string;
  user_id: string;
  goal: string;
  status: "active" | "archived";
  profile_snapshot: Record<string, unknown> | null;
  provider: string | null;
  model: string | null;
  weekly_hours?: number | null;
  experience_level?: string | null;
  created_at: string;
  updated_at: string;
}

interface MilestoneRow {
  id: string;
  roadmap_id: string;
  position: number;
  phase: string | null;
  title: string;
  description: string | null;
  skills: string[] | null;
  project_idea: string | null;
  effort_weeks: number | string | null;
  status: MilestoneStatus;
}

function snapshotString(row: RoadmapRow, key: string): string | null {
  const value = row.profile_snapshot?.[key];
  return typeof value === "string" && value.trim() ? value : null;
}
function snapshotNumber(row: RoadmapRow, key: string): number | null {
  const value = row.profile_snapshot?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toRoadmapView(row: RoadmapRow): RoadmapView {
  const level = row.experience_level ?? snapshotString(row, "experienceLevel");
  return {
    id: row.id,
    goal: row.goal,
    status: row.status,
    targetRole: snapshotString(row, "targetRole"),
    experienceLevel: (EXPERIENCE_LEVELS as readonly string[]).includes(level ?? "")
      ? (level as ExperienceLevel)
      : null,
    weeklyHours: row.weekly_hours ?? snapshotNumber(row, "weeklyHours"),
    summary: snapshotString(row, "summary"),
    // Demo unless explicitly stored as live; never present samples as real AI.
    demo: row.profile_snapshot?.demo !== false,
    provider: row.provider,
    model: row.model,
    totalWeeks: snapshotNumber(row, "totalWeeks"),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toMilestoneView(row: MilestoneRow): MilestoneView {
  return {
    id: row.id,
    roadmapId: row.roadmap_id,
    position: row.position,
    phase: row.phase,
    title: row.title,
    description: row.description,
    skills: row.skills ?? [],
    projectIdea: row.project_idea,
    effortWeeks: row.effort_weeks == null ? null : Number(row.effort_weeks),
    status: row.status,
  };
}

/** Honest DB error: missing table/columns = migration not applied yet. */
function dbError(error: { message: string; code?: string }): AiError {
  if (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /roadmaps|roadmap_milestones/.test(error.message)
  ) {
    return new AiError(
      "provider_unavailable",
      "Roadmap storage is not set up yet. Apply the Phase 09 migration (supabase/migrations/0008_phase09_career_modules.sql), then try again.",
    );
  }
  console.error("[roadmap] database error:", error.message);
  return new AiError("provider_unavailable", "Roadmap storage is unavailable right now. Please try again.");
}

type Supabase = Awaited<ReturnType<typeof requireApiUser>>["supabase"];

async function loadState(supabase: Supabase, userId: string) {
  const { data: rows, error } = await supabase
    .from("roadmaps")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(21);
  if (error) throw dbError(error);
  const all = (rows ?? []) as RoadmapRow[];
  const active = all.find((r) => r.status === "active") ?? null;
  const archived = all.filter((r) => r.status === "archived").slice(0, 10);

  let milestones: MilestoneView[] = [];
  if (active) {
    const { data, error: mError } = await supabase
      .from("roadmap_milestones")
      .select("*")
      .eq("roadmap_id", active.id)
      .order("position", { ascending: true });
    if (mError) throw dbError(mError);
    milestones = ((data ?? []) as MilestoneRow[]).map(toMilestoneView);
  }
  return {
    roadmap: active ? toRoadmapView(active) : null,
    milestones,
    progress: computeProgress(milestones.map((m) => m.status)),
    archived: archived.map(toRoadmapView),
    disclaimer: ROADMAP_DISCLAIMER,
  };
}

export async function GET(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    return Response.json(await loadState(supabase, userId));
  } catch (error) {
    return aiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const parsed = generateSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      throw new AiError("validation", undefined, zodFieldErrors(parsed.error));
    }
    const input = parsed.data;

    const profile = await fetchProfileContext(supabase, userId);
    const weeklyHours = input.weeklyHours ?? profile.weeklyHours ?? 8;
    const experienceLevel: ExperienceLevel = input.experienceLevel ?? "student";
    const targetRole = input.targetRole ?? profile.preferredRoles[0] ?? "Software Developer";
    const goal = input.goal ?? profile.careerGoal ?? `Become a ${targetRole}`;

    // AI call for quota/metering + (live only) narrative summary. Errors
    // (quota/rate/provider) propagate honestly instead of bypassing limits.
    const ai = await runAiFeature({
      supabase,
      userId,
      feature: "roadmap",
      input: {
        goal,
        weeklyHours,
        skills: profile.skills,
        interests: profile.interests,
        targetRole,
      },
    });

    const generated = generateRoadmap({
      profile,
      goal,
      targetRole,
      experienceLevel,
      weeklyHours,
    });
    // Live narrative -> summary; demo -> deterministic summary, labelled demo.
    const summary = ai.demo ? generated.summary : ai.content.slice(0, 4000);

    // Archive the previous active roadmap (unique one-active-per-user index).
    const { data: previous, error: prevError } = await supabase
      .from("roadmaps")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();
    if (prevError) throw dbError(prevError);
    const previousId = (previous as { id: string } | null)?.id ?? null;
    if (previousId) {
      const { error } = await supabase
        .from("roadmaps")
        .update({ status: "archived", updated_at: new Date().toISOString() })
        .eq("id", previousId)
        .eq("user_id", userId);
      if (error) throw dbError(error);
    }

    const restorePrevious = async () => {
      if (!previousId) return;
      await supabase
        .from("roadmaps")
        .update({ status: "active", updated_at: new Date().toISOString() })
        .eq("id", previousId)
        .eq("user_id", userId);
    };

    const baseRow = {
      user_id: userId,
      goal: generated.goal,
      status: "active",
      provider: ai.provider,
      model: ai.model,
      profile_snapshot: {
        summary,
        demo: ai.demo,
        targetRole: generated.targetRole,
        experienceLevel: generated.experienceLevel,
        weeklyHours: generated.weeklyHours,
        totalWeeks: generated.totalWeeks,
        matchedSkills: generated.matchedSkills,
        gapSkills: generated.gapSkills,
        profile: {
          skills: profile.skills,
          interests: profile.interests,
          preferredRoles: profile.preferredRoles,
          educationLevel: profile.educationLevel,
          degree: profile.degree,
          branch: profile.branch,
          graduationYear: profile.graduationYear,
        },
      },
    };

    // weekly_hours / experience_level exist only after migration 0008;
    // retry without them so generation still works pre-0008 (values are
    // already preserved in profile_snapshot).
    let inserted = await supabase
      .from("roadmaps")
      .insert({
        ...baseRow,
        weekly_hours: generated.weeklyHours,
        experience_level: generated.experienceLevel,
      })
      .select("*")
      .single();
    if (
      inserted.error &&
      /weekly_hours|experience_level|schema cache/i.test(inserted.error.message)
    ) {
      inserted = await supabase.from("roadmaps").insert(baseRow).select("*").single();
    }
    if (inserted.error || !inserted.data) {
      await restorePrevious();
      throw dbError(inserted.error ?? { message: "insert returned no row" });
    }
    const roadmapRow = inserted.data as RoadmapRow;

    const { error: milestonesError } = await supabase.from("roadmap_milestones").insert(
      generated.milestones.map((m) => ({ ...m, roadmap_id: roadmapRow.id })),
    );
    if (milestonesError) {
      // Roll back the empty roadmap and restore the previous active one.
      await supabase.from("roadmaps").delete().eq("id", roadmapRow.id).eq("user_id", userId);
      await restorePrevious();
      throw dbError(milestonesError);
    }

    const state = await loadState(supabase, userId);
    return Response.json(
      { ...state, demo: ai.demo, provider: ai.provider, model: ai.model, usage: ai.usage },
      { status: 201 },
    );
  } catch (error) {
    return aiErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const { data, error } = await supabase
      .from("roadmaps")
      .update({ status: "archived", updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("status", "active")
      .select("id");
    if (error) throw dbError(error);
    const archivedIds = ((data ?? []) as { id: string }[]).map((r) => r.id);
    const state = await loadState(supabase, userId);
    return Response.json({ ...state, archivedRoadmapId: archivedIds[0] ?? null });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
