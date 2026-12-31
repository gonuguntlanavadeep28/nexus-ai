import { requireUuid } from "@/lib/phase08/server";
/**
 * PATCH /api/v1/roadmap/items/[id] — set one milestone's status.
 *
 * Own-only, defence in depth: own-row RLS on roadmap_milestones (via the
 * parent roadmap) + an explicit ownership check through the roadmap join
 * before updating. Another user's milestone id returns 404 (no leak).
 * Client-sent user_id / extra fields are rejected by the strict schema.
 * Returns the updated milestone plus recomputed weighted progress.
 */
import { z } from "zod";
import { aiErrorResponse, parseJsonBody, requireApiUser } from "@/lib/ai/api-auth";
import { AiError } from "@/lib/ai/types";
import { zodFieldErrors } from "@/lib/ai/validation";
import {
  computeProgress,
  MILESTONE_STATUSES,
  type MilestoneStatus,
  type MilestoneView,
} from "@/lib/phase09/roadmap";

export const dynamic = "force-dynamic";

const patchSchema = z.strictObject({
  status: z.enum(MILESTONE_STATUSES),
});
const idSchema = z.uuid();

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
  roadmaps: { user_id: string } | { user_id: string }[] | null;
}

function toView(row: MilestoneRow): MilestoneView {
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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const { id } = await params;
    requireUuid(id, "Roadmap item");
    if (!idSchema.safeParse(id).success) throw new AiError("not_found", "That milestone was not found.");

    const parsed = patchSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      throw new AiError("validation", undefined, zodFieldErrors(parsed.error));
    }

    // Explicit ownership check via the parent roadmap (RLS also applies).
    const { data: existing, error: findError } = await supabase
      .from("roadmap_milestones")
      .select("*, roadmaps!inner(user_id)")
      .eq("id", id)
      .maybeSingle();
    if (findError) {
      console.error("[roadmap] milestone lookup failed:", findError.message);
      throw new AiError("provider_unavailable", "Roadmap storage is unavailable right now. Please try again.");
    }
    const row = existing as MilestoneRow | null;
    const owner = Array.isArray(row?.roadmaps) ? row.roadmaps[0]?.user_id : row?.roadmaps?.user_id;
    if (!row || owner !== userId) throw new AiError("not_found", "That milestone was not found.");

    const { data: updated, error: updateError } = await supabase
      .from("roadmap_milestones")
      .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (updateError || !updated) {
      console.error("[roadmap] milestone update failed:", updateError?.message);
      throw new AiError("provider_unavailable", "Could not update that milestone. Please try again.");
    }

    const { data: siblings, error: siblingsError } = await supabase
      .from("roadmap_milestones")
      .select("status")
      .eq("roadmap_id", row.roadmap_id);
    if (siblingsError) {
      console.error("[roadmap] progress lookup failed:", siblingsError.message);
      throw new AiError("provider_unavailable", "Milestone updated, but progress could not be reloaded.");
    }
    const progress = computeProgress(
      ((siblings ?? []) as { status: MilestoneStatus }[]).map((s) => s.status),
    );

    return Response.json({
      milestone: toView({ ...(updated as MilestoneRow), roadmaps: row.roadmaps }),
      progress,
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
