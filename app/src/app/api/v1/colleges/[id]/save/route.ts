import { requireUuid } from "@/lib/phase08/server";
import { errResponse, requireUser } from "@/lib/phase08/server";
export const dynamic = "force-dynamic";
/** POST save / DELETE unsave — own row only (RLS + session id). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await requireUser(req);
    const { id } = await params;
    requireUuid(id, "College");
    const { error } = await supabase.from("saved_colleges")
      .upsert({ user_id: userId, college_id: id }, { onConflict: "user_id,college_id" });
    if (error) throw error;
    return Response.json({ saved: true });
  } catch (e) { return errResponse(e); }
}
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId } = await requireUser(req);
    const { id } = await params;
    requireUuid(id, "College");
    const { error } = await supabase.from("saved_colleges").delete()
      .eq("user_id", userId).eq("college_id", id);
    if (error) throw error;
    return Response.json({ saved: false });
  } catch (e) { return errResponse(e); }
}
