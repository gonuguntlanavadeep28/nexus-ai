/**
 * GET /api/v1/ai/usage — today's count (Asia/Kolkata), limit, mode
 * (demo/live) and provider/model NAME only. Keys never leave the server.
 */
import { aiErrorResponse, requireApiUser } from "@/lib/ai/api-auth";
import { getUsageToday } from "@/lib/ai/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { supabase, userId } = await requireApiUser(request);
    const usage = await getUsageToday(supabase, userId);
    return Response.json(usage);
  } catch (error) {
    return aiErrorResponse(error);
  }
}
