/**
 * POST /api/v1/ai/feature — one-shot structured tools: projects,
 * interview-questions, interview-evaluate, resume-feedback, skill-gap,
 * roadmap. Same quota/metering/guardrails as chat; results are returned
 * (not persisted as conversations).
 */
import { followUpsFor } from "@/lib/ai/demo";
import { aiErrorResponse, parseJsonBody, requireApiUser } from "@/lib/ai/api-auth";
import { runAiFeature } from "@/lib/ai/service";
import { AiError } from "@/lib/ai/types";
import { featureRequestSchema, zodFieldErrors } from "@/lib/ai/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const parsed = featureRequestSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      throw new AiError("validation", undefined, zodFieldErrors(parsed.error));
    }
    const { feature, ...input } = parsed.data;
    const result = await runAiFeature({ supabase, userId, feature, input });
    return Response.json({
      feature,
      content: result.content,
      demo: result.demo,
      provider: result.provider,
      model: result.model,
      followUps: followUpsFor(feature),
      usage: result.usage,
    });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
