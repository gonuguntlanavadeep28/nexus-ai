import { z } from "zod";
import { cleanText } from "@/lib/phase08/validation";

export const CATEGORIES = [
  "general",
  "academics",
  "placements",
  "projects",
  "higher-studies",
  "campus-life",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABELS: Record<Category, string> = {
  general: "General",
  academics: "Academics",
  placements: "Placements",
  projects: "Projects",
  "higher-studies": "Higher studies",
  "campus-life": "Campus life",
};

const text = (min: number, max: number) =>
  z
    .string()
    .transform(cleanText)
    .pipe(
      z
        .string()
        .min(min)
        .max(max)
        .refine(
          (v) => (v.match(/https?:\/\//gi) ?? []).length <= 2,
          "At most 2 links allowed",
        ),
    );

const tag = z
  .string()
  .transform((s) => cleanText(s).toLowerCase().replace(/\s+/g, "-"))
  .pipe(z.string().min(2).max(30).regex(/^[a-z0-9-]+$/, "Tags: letters, numbers, hyphens"));

export const postSchema = z
  .object({
    title: text(10, 140),
    body: text(20, 8000),
    category: z.enum(CATEGORIES),
    postType: z.enum(["discussion", "question"]),
    tags: z.array(tag).max(5).default([]),
  })
  .strict();
export type PostInput = z.infer<typeof postSchema>;

export const postPatchSchema = postSchema.partial().strict();

export const discussionActionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("comment"),
      postId: z.string().uuid(),
      parentCommentId: z.string().uuid().optional().nullable(),
      body: z.string(),
    })
    .strict(),
  z
    .object({ action: z.literal("edit_comment"), commentId: z.string().uuid(), body: z.string() })
    .strict(),
  z.object({ action: z.literal("delete_comment"), commentId: z.string().uuid() }).strict(),
  z
    .object({
      action: z.literal("toggle_like"),
      targetType: z.enum(["post", "comment"]),
      targetId: z.string().uuid(),
    })
    .strict(),
  z.object({ action: z.literal("toggle_save"), postId: z.string().uuid() }).strict(),
  z
    .object({
      action: z.literal("accept_answer"),
      postId: z.string().uuid(),
      commentId: z.string().uuid().nullable(),
    })
    .strict(),
  z
    .object({
      action: z.literal("report"),
      targetType: z.enum(["post", "comment"]),
      targetId: z.string().uuid(),
      reason: z.string(),
      details: z.string().optional().nullable(),
    })
    .strict(),
]);

export const notificationActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("mark_read"), id: z.string().uuid() }).strict(),
  z.object({ action: z.literal("mark_all_read") }).strict(),
  z.object({ action: z.literal("generate_reminders") }).strict(),
]);

export const adminUserActionSchema = z
  .object({
    userId: z.string().uuid(),
    action: z.enum(["suspend", "reactivate", "promote", "demote"]),
  })
  .strict();

const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^https?:\/\/[^\s]+$/i.test(v), "Must be a valid http(s) URL");

export const collegeSchema = z
  .object({
    name: text(3, 160),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers, hyphens")
      .max(120),
    city: text(2, 80),
    state: text(2, 80),
    type: z.enum([
      "iit",
      "nit",
      "iiit",
      "government",
      "private",
      "deemed",
      "polytechnic",
      "other",
    ]),
    establishedYear: z.number().int().min(1800).max(2100).optional().nullable(),
    websiteUrl: url.optional().nullable(),
    overview: text(0, 2000).optional().nullable(),
    // Source attribution is mandatory for every factual college record.
    sourceUrl: url,
    sourceName: text(2, 160),
    lastVerifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Verification date required"),
    academicYear: text(0, 20).optional().nullable(),
    isPublished: z.boolean().default(false),
  })
  .strict();
export type CollegeInput = z.infer<typeof collegeSchema>;

export const collegePatchSchema = collegeSchema
  .partial()
  .extend({ id: z.string().uuid() })
  .strict();

export const adminContentActionSchema = z
  .object({
    targetType: z.enum(["post", "comment", "experience"]),
    targetId: z.string().uuid(),
    action: z.enum(["remove", "restore"]),
    reason: text(0, 300).optional().nullable(),
  })
  .strict();
