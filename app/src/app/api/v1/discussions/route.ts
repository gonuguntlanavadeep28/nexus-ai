import {
  ApiError,
  authorNames,
  enforceDailyLimit,
  errResponse,
  parseBody,
  requireUser,
} from "@/lib/phase08/server";
import { fieldErrors } from "@/lib/phase08/validation";
import { targetCounts, throwDb } from "@/lib/phase10/server";
import { CATEGORIES, postSchema } from "@/lib/phase10/validation";
export const dynamic = "force-dynamic";

const POST_COLS =
  "id, author_id, title, body, tags, category, post_type, status, accepted_comment_id, created_at, updated_at";

/** GET /api/v1/discussions?q=&category=&type=&sort=new|top&saved=1&mine=1 */
export async function GET(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
    const category = url.searchParams.get("category") ?? "";
    const type = url.searchParams.get("type") ?? "";
    const sort = url.searchParams.get("sort") === "top" ? "top" : "new";
    const savedOnly = url.searchParams.get("saved") === "1";
    const mineOnly = url.searchParams.get("mine") === "1";

    let savedIds: string[] | null = null;
    if (savedOnly) {
      const { data, error } = await supabase
        .from("saves")
        .select("target_id")
        .eq("user_id", userId)
        .eq("target_type", "post");
      if (error) throwDb(error);
      savedIds = (data ?? []).map((r) => r.target_id);
      if (!savedIds.length) return Response.json({ posts: [] });
    }

    let query = supabase.from("community_posts").select(POST_COLS).limit(100);
    // Published for everyone; own removed posts visible to their author.
    query = query.or(`status.eq.published,author_id.eq.${userId}`);
    if (category && (CATEGORIES as readonly string[]).includes(category))
      query = query.eq("category", category);
    if (type === "question" || type === "discussion") query = query.eq("post_type", type);
    if (mineOnly) query = query.eq("author_id", userId);
    if (savedIds) query = query.in("id", savedIds);
    if (q) {
      const safe = q.replace(/[%_,();:*\\"']/g, " ").trim();
      if (safe)
        query = query.or(
          `title.ilike.%${safe}%,body.ilike.%${safe}%,tags.cs.{${safe.toLowerCase().replace(/\s+/g, "-")}}`,
        );
    }
    query = query.order("created_at", { ascending: false });
    const { data, error } = await query;
    if (error) throwDb(error);
    const posts = data ?? [];
    const ids = posts.map((p) => p.id);
    const [names, likes, saves] = await Promise.all([
      authorNames(supabase, posts.map((p) => p.author_id)),
      targetCounts(supabase, "likes", "post", ids, userId),
      targetCounts(supabase, "saves", "post", ids, userId),
    ]);
    const { data: commentRows } = ids.length
      ? await supabase.from("comments").select("post_id").in("post_id", ids).eq("status", "published")
      : { data: [] };
    const commentCounts = new Map<string, number>();
    for (const c of commentRows ?? [])
      commentCounts.set(c.post_id, (commentCounts.get(c.post_id) ?? 0) + 1);

    const out = posts.map((p) => ({
      ...p,
      authorName: names.get(p.author_id) ?? "Student",
      likeCount: likes.get(p.id)?.count ?? 0,
      likedByMe: likes.get(p.id)?.mine ?? false,
      savedByMe: saves.get(p.id)?.mine ?? false,
      commentCount: commentCounts.get(p.id) ?? 0,
      mine: p.author_id === userId,
    }));
    if (sort === "top") out.sort((a, b) => b.likeCount - a.likeCount);
    return Response.json({ posts: out });
  } catch (e) {
    return errResponse(e);
  }
}

/** POST create discussion/question. */
export async function POST(req: Request) {
  try {
    const { supabase, userId } = await requireUser(req);
    const parsed = postSchema.safeParse(await parseBody(req));
    if (!parsed.success)
      throw new ApiError(400, "validation", "Post is invalid.", fieldErrors(parsed.error));
    const v = parsed.data;
    await enforceDailyLimit(supabase, "community_posts", "author_id", userId, 5, "posts");
    const { data: dup } = await supabase
      .from("community_posts")
      .select("id")
      .eq("author_id", userId)
      .eq("title", v.title)
      .gte("created_at", new Date(Date.now() - 3600000).toISOString())
      .limit(1);
    if (dup?.length) throw new ApiError(409, "duplicate", "You posted this recently.");
    const { data, error } = await supabase
      .from("community_posts")
      .insert({
        author_id: userId,
        title: v.title,
        body: v.body,
        category: v.category,
        post_type: v.postType,
        tags: [...new Set(v.tags)],
      })
      .select(POST_COLS)
      .single();
    if (error) throwDb(error);
    return Response.json({ post: data }, { status: 201 });
  } catch (e) {
    return errResponse(e);
  }
}
