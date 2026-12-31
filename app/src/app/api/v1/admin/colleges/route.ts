import { ApiError, errResponse, parseBody } from "@/lib/phase08/server";
import { fieldErrors } from "@/lib/phase08/validation";
import { audit, requireAdmin, throwDb } from "@/lib/phase10/server";
import { collegePatchSchema, collegeSchema, type CollegeInput } from "@/lib/phase10/validation";
export const dynamic = "force-dynamic";

const COLS =
  "id, name, slug, city, state, type, established_year, website_url, overview, source_url, source_name, last_verified_at, academic_year, is_published, created_at, updated_at";

function toRow(v: Partial<CollegeInput>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (v.name !== undefined) row.name = v.name;
  if (v.slug !== undefined) row.slug = v.slug;
  if (v.city !== undefined) row.city = v.city;
  if (v.state !== undefined) row.state = v.state;
  if (v.type !== undefined) row.type = v.type;
  if (v.establishedYear !== undefined) row.established_year = v.establishedYear;
  if (v.websiteUrl !== undefined) row.website_url = v.websiteUrl || null;
  if (v.overview !== undefined) row.overview = v.overview || null;
  if (v.sourceUrl !== undefined) row.source_url = v.sourceUrl;
  if (v.sourceName !== undefined) row.source_name = v.sourceName;
  if (v.lastVerifiedAt !== undefined) row.last_verified_at = v.lastVerifiedAt;
  if (v.academicYear !== undefined) row.academic_year = v.academicYear || null;
  if (v.isPublished !== undefined) row.is_published = v.isPublished;
  return row;
}

/** Admin college list incl. unpublished (public API shows published only). */
export async function GET(req: Request) {
  try {
    const { supabase } = await requireAdmin(req);
    const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
    let query = supabase.from("colleges").select(COLS).order("name").limit(200);
    if (q) query = query.ilike("name", `%${q.replace(/[%_]/g, " ")}%`);
    const { data, error } = await query;
    if (error) throwDb(error);
    return Response.json({ colleges: data ?? [] });
  } catch (e) {
    return errResponse(e);
  }
}

/** Create college — source URL/name/verification date are mandatory. */
export async function POST(req: Request) {
  try {
    const { supabase, userId: adminId } = await requireAdmin(req);
    const parsed = collegeSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "College is invalid.", fieldErrors(parsed.error));
    const { data, error } = await supabase
      .from("colleges")
      .insert(toRow(parsed.data))
      .select(COLS)
      .single();
    if (error) {
      if (/duplicate|unique/i.test(error.message))
        throw new ApiError(409, "duplicate", "A college with this slug or name+city exists.");
      throwDb(error);
    }
    await audit(supabase, adminId, "college_create", "college", data.id, {
      slug: data.slug,
      sourceUrl: parsed.data.sourceUrl,
    });
    return Response.json({ college: data }, { status: 201 });
  } catch (e) {
    return errResponse(e);
  }
}

/** Edit / publish / unpublish. Factual edits require source fields in payload
 *  when source fields change; publish toggle alone is allowed. */
export async function PATCH(req: Request) {
  try {
    const { supabase, userId: adminId } = await requireAdmin(req);
    const parsed = collegePatchSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "College update is invalid.", fieldErrors(parsed.error));
    const { id, ...rest } = parsed.data;
    const factualKeys = ["name", "city", "state", "type", "establishedYear", "overview"];
    const touchesFacts = factualKeys.some((k) => k in rest);
    if (touchesFacts && (!rest.sourceUrl || !rest.sourceName || !rest.lastVerifiedAt))
      throw new ApiError(
        400,
        "validation",
        "Editing factual fields requires sourceUrl, sourceName and lastVerifiedAt.",
      );
    const { data, error } = await supabase
      .from("colleges")
      .update(toRow(rest))
      .eq("id", id)
      .select(COLS)
      .maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new ApiError(404, "not_found", "College not found.");
    await audit(supabase, adminId, "college_update", "college", id, {
      fields: Object.keys(rest),
      isPublished: data.is_published,
    });
    return Response.json({ college: data });
  } catch (e) {
    return errResponse(e);
  }
}
