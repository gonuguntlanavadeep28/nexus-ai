export interface CollegeRow {
  id: string; name: string; slug: string; city: string; state: string;
  type: string; established_year: number | null; accreditation: string | null;
  website_url: string | null; overview: string | null;
  source_url: string; source_name?: string | null; academic_year?: string | null;
  last_verified_at: string; is_published: boolean;
}
export interface CourseRow {
  id: string; college_id: string; name: string; level: string; branch?: string | null;
  duration_years: number | null; total_fee_inr: number | null; fee_notes: string | null;
  eligibility: string | null; min_marks_percent: number | null;
  source_url: string; source_name?: string | null; academic_year?: string | null;
  last_verified_at: string;
}
export interface PlacementRow {
  id: string; college_id: string; year: number;
  median_package_inr: number | null; highest_package_inr: number | null;
  placement_percent: number | null; notes: string | null;
  source_url: string; source_name?: string | null; last_verified_at: string;
}
export interface RankingRow {
  id: string; college_id: string; body: string; category: string; rank: number;
  year: number; source_url: string; source_name?: string | null; last_verified_at: string;
}
export interface CollegeDetail extends CollegeRow {
  courses: CourseRow[]; placements: PlacementRow[]; rankings: RankingRow[];
  saved: boolean;
}
export interface ExperienceRow {
  id: string; author_id: string; company: string; role: string; location: string | null;
  rounds: { name: string; description?: string }[]; outcome: string | null;
  tips: string | null; status: string; created_at: string; updated_at: string;
  interview_date?: string | null; difficulty?: string | null;
  description?: string | null;
  questions?: { question: string; topic?: string }[];
  author_name?: string; like_count?: number; comment_count?: number;
  liked?: boolean; saved?: boolean;
}
export const NOT_VERIFIED = "Information not verified";
export function inr(v: number | null | undefined): string {
  if (v == null) return NOT_VERIFIED;
  return "₹" + v.toLocaleString("en-IN");
}
export function typeLabel(t: string): string {
  return ({ iit: "IIT", nit: "NIT", iiit: "IIIT", government: "Government",
    private: "Private", deemed: "Deemed university", polytechnic: "Polytechnic",
    other: "Other" } as Record<string, string>)[t] ?? t;
}
