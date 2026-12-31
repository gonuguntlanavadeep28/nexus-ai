import type { ProfileRow, StudentProfileRow } from "@/lib/supabase/types";

export interface ProfileFormInitial {
  fullName: string;
  educationLevel: string;
  degree: string;
  branch: string;
  college: string;
  state: string;
  graduationYear: string;
  sscPercentage: string;
  intermediatePercentage: string;
  marksValue: string;
  marksUnit: string;
  skills: string[];
  interests: string[];
  preferredRoles: string[];
  careerGoal: string;
  weeklyHours: string;
}

export function initialFromRows(
  profile: ProfileRow | null,
  student: StudentProfileRow | null,
): ProfileFormInitial {
  const num = (value: number | null | undefined) =>
    value === null || value === undefined ? "" : String(value);
  return {
    fullName: profile?.display_name ?? "",
    educationLevel: student?.education_level ?? "",
    degree: student?.degree ?? "",
    branch: student?.branch ?? "",
    college: student?.college_name ?? "",
    state: student?.state ?? "",
    graduationYear: num(student?.graduation_year),
    sscPercentage: num(student?.ssc_percentage),
    intermediatePercentage: num(student?.intermediate_percentage),
    marksValue: num(student?.marks_value),
    marksUnit: student?.marks_unit ?? "percent",
    skills: student?.skills ?? [],
    interests: student?.interests ?? [],
    preferredRoles: student?.preferred_roles ?? [],
    careerGoal: student?.career_goal ?? "",
    weeklyHours: num(student?.weekly_hours),
  };
}

