import type { StudentProfileRow } from "@/lib/supabase/types";

/**
 * Transparent, rule-based dashboard insights from the student's OWN profile.
 * No AI score is invented: progress = profile completeness + milestone
 * completion, and project ideas are matched by simple keyword rules and
 * labelled as recommendations in the UI.
 */

const PROFILE_FIELDS: (keyof StudentProfileRow)[] = [
  "education_level",
  "degree",
  "branch",
  "college_name",
  "state",
  "graduation_year",
  "ssc_percentage",
  "intermediate_percentage",
  "marks_value",
  "career_goal",
  "weekly_hours",
];

export function profileCompleteness(student: StudentProfileRow | null): number {
  if (!student) return 0;
  const filled = PROFILE_FIELDS.filter((field) => {
    const value = student[field];
    return value !== null && value !== undefined && value !== "";
  }).length;
  const lists =
    (student.skills.length ? 1 : 0) +
    (student.interests.length ? 1 : 0) +
    (student.preferred_roles.length ? 1 : 0);
  return Math.round(((filled + lists) / (PROFILE_FIELDS.length + 3)) * 100);
}

interface ProjectRule {
  keywords: string[];
  title: string;
  description: string;
  skills: string[];
}

const PROJECT_RULES: ProjectRule[] = [
  {
    keywords: ["python", "machine learning", "ml", "ai", "data", "tensorflow", "pytorch"],
    title: "Campus placement predictor",
    description:
      "Train a small model on a public dataset, explain its limits honestly, and present accuracy with a confusion matrix.",
    skills: ["Python", "Data cleaning", "Model evaluation"],
  },
  {
    keywords: ["react", "javascript", "typescript", "web", "frontend", "next"],
    title: "Student club event platform",
    description:
      "Build a responsive site with registration, search and an admin view — deploy it and write up the architecture.",
    skills: ["React", "Forms", "Deployment"],
  },
  {
    keywords: ["java", "spring", "backend", "node", "api", "sql", "database"],
    title: "Library management API",
    description:
      "Design a REST API with authentication, role-based access and tests; document every endpoint.",
    skills: ["API design", "Auth", "Testing"],
  },
  {
    keywords: ["android", "kotlin", "flutter", "mobile"],
    title: "Attendance tracker app",
    description:
      "Offline-first mobile app with local storage, reminders and a clean empty-state design.",
    skills: ["Mobile UI", "Local storage", "Notifications"],
  },
  {
    keywords: ["c++", "dsa", "algorithms", "competitive"],
    title: "Visual algorithm playground",
    description:
      "Animate sorting and graph algorithms step by step with complexity notes for each.",
    skills: ["Algorithms", "Visualisation", "Complexity analysis"],
  },
  {
    keywords: ["cloud", "devops", "aws", "docker", "linux"],
    title: "Deploy a portfolio with CI/CD",
    description:
      "Containerise a small app, automate tests and deployment, and document the pipeline.",
    skills: ["Docker", "CI/CD", "Cloud basics"],
  },
];

export function recommendedProjects(student: StudentProfileRow | null) {
  const haystack = [
    ...(student?.skills ?? []),
    ...(student?.interests ?? []),
    ...(student?.preferred_roles ?? []),
    student?.career_goal ?? "",
  ]
    .join(" ")
    .toLowerCase();
  const matched = PROJECT_RULES.filter((rule) =>
    rule.keywords.some((keyword) => haystack.includes(keyword)),
  );
  const fallback = PROJECT_RULES.filter((rule) => !matched.includes(rule));
  return [...matched, ...fallback].slice(0, 3).map((rule) => ({
    title: rule.title,
    description: rule.description,
    skills: rule.skills,
    matched: matched.includes(rule),
  }));
}

export const ACTIVITY_LABELS: Record<string, string> = {
  onboarding_completed: "Completed onboarding",
  profile_updated: "Updated profile",
  milestone_added: "Added a learning milestone",
};
