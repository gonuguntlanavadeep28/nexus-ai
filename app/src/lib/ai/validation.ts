/**
 * Zod input validation for AI API routes (server re-validates always;
 * unknown fields rejected, client-sent user_id/role never accepted).
 * Caps: chat 4000, resume 12000, interview answer 6000 chars.
 */
import { z } from "zod";
import { CHAT_MODES, TOOL_FEATURES } from "./types";

const difficulty = z.enum(["beginner", "intermediate", "advanced"]);
const shortText = (max: number) => z.string().trim().min(1).max(max);
const stringList = z.array(z.string().trim().min(1).max(60)).max(30);

export const chatRequestSchema = z.strictObject({
  mode: z.enum(CHAT_MODES).default("mentor"),
  message: shortText(4000),
  conversationId: z.uuid().optional(),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const featureRequestSchema = z
  .strictObject({
    feature: z.enum(TOOL_FEATURES),
    message: shortText(4000).optional(),
    topic: shortText(200).optional(),
    targetRole: shortText(120).optional(),
    difficulty: difficulty.optional(),
    count: z.number().int().min(1).max(15).optional(),
    question: shortText(2000).optional(),
    answer: shortText(6000).optional(),
    resumeText: z.string().trim().min(20).max(12_000).optional(),
    goal: shortText(500).optional(),
    weeklyHours: z.number().min(1).max(80).optional(),
    skills: stringList.optional(),
    interests: stringList.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.feature === "interview-evaluate") {
      if (!value.question)
        ctx.addIssue({ code: "custom", path: ["question"], message: "Enter the interview question" });
      if (!value.answer)
        ctx.addIssue({ code: "custom", path: ["answer"], message: "Enter your answer to evaluate" });
    }
    if (value.feature === "resume-feedback" && !value.resumeText) {
      ctx.addIssue({
        code: "custom",
        path: ["resumeText"],
        message: "Paste your resume text (at least a few lines)",
      });
    }
  });
export type FeatureRequest = z.infer<typeof featureRequestSchema>;

/** Flatten Zod issues into the API's { field: message } map. */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "request";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}
