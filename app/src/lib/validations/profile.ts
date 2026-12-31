import { z } from "zod";

/**
 * Onboarding / profile validation — shared by the client form (fast
 * feedback) and the server action (the authority). The server NEVER trusts
 * a client-sent user id; rows are written with the session user's id only.
 */

export const EDUCATION_LEVELS = [
  { value: "btech", label: "B.Tech student" },
  { value: "diploma", label: "Diploma student" },
  { value: "graduate", label: "Engineering graduate" },
  { value: "other", label: "Other" },
] as const;

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep", "Puducherry",
] as const;

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long`)
    .optional()
    .transform((value) => (value ? value : undefined));

const percentage = (label: string) =>
  z
    .string()
    .trim()
    .optional()
    .transform((value, ctx) => {
      if (!value) return undefined;
      const parsed = Number(value);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
        ctx.addIssue({
          code: "custom",
          message: `${label} must be between 0 and 100`,
        });
        return z.NEVER;
      }
      return Math.round(parsed * 100) / 100;
    });

const tagList = (label: string, maxItems: number) =>
  z
    .array(z.string().trim().min(1).max(40, `${label} entries must be 40 characters or less`))
    .max(maxItems, `Add at most ${maxItems} ${label.toLowerCase()}`)
    .transform((items) => {
      const seen = new Set<string>();
      return items.filter((item) => {
        const key = item.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    });

export const profileSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(60, "Name is too long"),
    educationLevel: z.enum(["diploma", "btech", "graduate", "other"], {
      message: "Select your education level",
    }),
    degree: optionalText(80, "Degree"),
    branch: optionalText(80, "Branch"),
    college: optionalText(140, "College"),
    state: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value ? value : undefined))
      .refine(
        (value) => value === undefined || (INDIAN_STATES as readonly string[]).includes(value),
        "Select a valid state",
      ),
    graduationYear: z
      .string()
      .trim()
      .optional()
      .transform((value, ctx) => {
        if (!value) return undefined;
        const parsed = Number(value);
        if (!Number.isInteger(parsed) || parsed < 2015 || parsed > 2040) {
          ctx.addIssue({
            code: "custom",
            message: "Graduation year must be between 2015 and 2040",
          });
          return z.NEVER;
        }
        return parsed;
      }),
    sscPercentage: percentage("SSC percentage"),
    intermediatePercentage: percentage("Intermediate percentage"),
    marksValue: z.string().trim().optional(),
    marksUnit: z.enum(["percent", "cgpa"]).default("percent"),
    skills: tagList("Skills", 30),
    interests: tagList("Interests", 15),
    preferredRoles: tagList("Preferred roles", 10),
    careerGoal: optionalText(120, "Career goal"),
    weeklyHours: z
      .string()
      .trim()
      .optional()
      .transform((value, ctx) => {
        if (!value) return undefined;
        const parsed = Number(value);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 80) {
          ctx.addIssue({
            code: "custom",
            message: "Weekly hours must be between 1 and 80",
          });
          return z.NEVER;
        }
        return parsed;
      }),
  })
  .superRefine((values, ctx) => {
    if (values.marksValue) {
      const parsed = Number(values.marksValue);
      const max = values.marksUnit === "cgpa" ? 10 : 100;
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > max) {
        ctx.addIssue({
          code: "custom",
          path: ["marksValue"],
          message:
            values.marksUnit === "cgpa"
              ? "CGPA must be between 0 and 10"
              : "B.Tech percentage must be between 0 and 100",
        });
      }
    }
    if (values.skills.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["skills"],
        message: "Add at least one technical skill",
      });
    }
  })
  .transform((values) => ({
    ...values,
    marksValue: values.marksValue
      ? Math.round(Number(values.marksValue) * 100) / 100
      : undefined,
  }));

export type ProfileValues = z.infer<typeof profileSchema>;

/** Per-step field groups for the multi-step onboarding form. */
export const PROFILE_STEPS = [
  {
    id: "education",
    title: "Your education",
    fields: [
      "fullName",
      "educationLevel",
      "degree",
      "branch",
      "college",
      "state",
      "graduationYear",
    ],
  },
  {
    id: "marks",
    title: "Your marks",
    fields: ["sscPercentage", "intermediatePercentage", "marksValue", "marksUnit"],
  },
  {
    id: "direction",
    title: "Your direction",
    fields: ["skills", "interests", "preferredRoles", "careerGoal", "weeklyHours"],
  },
] as const;
