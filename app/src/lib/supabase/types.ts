/** Row shapes for the Phase 06 tables (migrations 0002 + 0005). */

export type EducationLevel = "diploma" | "btech" | "graduate" | "other";
export type MarksUnit = "percent" | "cgpa";

export interface ProfileRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
  role: "student" | "admin";
  status: "active" | "suspended";
  created_at: string;
  updated_at: string;
}

export interface StudentProfileRow {
  user_id: string;
  education_level: EducationLevel | null;
  degree: string | null;
  branch: string | null;
  college_name: string | null;
  college_id: string | null;
  state: string | null;
  graduation_year: number | null;
  ssc_percentage: number | null;
  intermediate_percentage: number | null;
  marks_value: number | null;
  marks_unit: MarksUnit | null;
  skills: string[];
  interests: string[];
  preferred_roles: string[];
  career_goal: string | null;
  weekly_hours: number | null;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LearningGoalRow {
  id: string;
  user_id: string;
  title: string;
  target_date: string | null;
  status: "active" | "completed" | "archived";
  created_at: string;
  updated_at: string;
}

export interface ActivityEventRow {
  id: string;
  user_id: string;
  event_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
}
