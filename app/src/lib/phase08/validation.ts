import { z } from "zod";

/** Strip HTML tags + control chars; user content is always rendered as text. */
export function cleanText(s: string): string {
  return s.replace(/<[^>]*>/g, "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}
const text = (min: number, max: number) =>
  z.string().transform(cleanText).pipe(z.string().min(min).max(max)
    .refine((v) => (v.match(/https?:\/\//gi) ?? []).length <= 2, "At most 2 links allowed"));

export const experienceSchema = z.object({
  company: text(2, 80),
  role: text(2, 80),
  location: text(0, 80).optional().nullable(),
  interviewDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(
    (d) => { const t = Date.parse(d); return !Number.isNaN(t) && t <= Date.now() + 86400000 && t > Date.parse("2015-01-01"); },
    "Interview date must be in the past").optional().nullable(),
  difficulty: z.enum(["easy", "medium", "hard", "very_hard"]),
  description: text(20, 10000),
  outcome: z.enum(["offer", "rejected", "waiting", "not_disclosed"]).optional().nullable(),
  tips: text(0, 10000).optional().nullable(),
  rounds: z.array(z.object({ name: text(1, 80), description: text(0, 2000).optional() })).max(10).default([]),
  questions: z.array(z.object({ question: text(5, 1000), topic: text(0, 60).optional() })).max(30).default([]),
}).strict();
export type ExperienceInput = z.infer<typeof experienceSchema>;

export const commentSchema = z.object({ body: text(2, 4000) }).strict();
export const reportSchema = z.object({
  targetType: z.enum(["experience", "comment"]),
  targetId: z.string().uuid(),
  reason: z.enum(["spam", "abuse", "misinformation", "personal_data", "other"]),
  details: text(0, 1000).optional().nullable(),
}).strict();
export const moderationSchema = z.object({
  reportId: z.string().uuid(),
  action: z.enum(["dismiss", "remove_content", "restore_content"]),
}).strict();

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of error.issues) out[i.path.join(".") || "form"] = i.message;
  return out;
}
