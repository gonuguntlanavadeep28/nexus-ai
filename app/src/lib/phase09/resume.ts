/**
 * NEXUS AI — Phase 09 Resume Analyser: deterministic checks + report shape.
 *
 * Server-only (imported by /api/v1/resume routes; the client component
 * imports types only, which are erased at build time).
 *
 * PDF extraction uses `unpdf` pinned to an exact version in package.json
 * (3.1.1, latest at implementation time). Why unpdf: it is a maintained,
 * serverless-friendly wrapper around Mozilla PDF.js with no native
 * dependencies and no canvas requirement for text extraction, so it runs
 * in a plain Node.js route handler — unlike pdf-parse (unmaintained,
 * debug-mode file reads) or pdfjs-dist directly (worker/font wiring).
 * Pinning exact avoids silent extractor behaviour changes between deploys.
 *
 * The ATS estimate is a transparent, deterministic heuristic computed
 * from the checks below (sections, skills, quantified bullets, structure,
 * length, job-description keyword match). It is NOT any employer's real
 * screening system — the disclaimer travels with every report.
 */
import { extractText, getDocumentProxy } from "unpdf";
import { z } from "zod";

export const RESUME_BUCKET = "resumes";
export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB, matches DB check
export const MAX_RESUME_TEXT_CHARS = 30_000;
export const MIN_RESUME_CHARS = 100;
export const MIN_RESUME_WORDS = 15;
export const MAX_JOB_DESCRIPTION_CHARS = 8_000;
export const ATS_DISCLAIMER = "AI-assessed estimate — not any employer's real screening system";

/* ------------------------------------------------------------------ */
/* Validation (strict: unknown fields, incl. any client-sent user_id,  */
/* are rejected; identity always comes from the session upstream).    */
/* ------------------------------------------------------------------ */

const targetRole = z.string().trim().max(120).optional();
const jobDescription = z.string().trim().max(MAX_JOB_DESCRIPTION_CHARS).optional();

export const resumeJsonSchema = z.strictObject({
  text: z
    .string()
    .trim()
    .min(MIN_RESUME_CHARS, "Paste more of your resume — at least a few lines of text")
    .max(MAX_RESUME_TEXT_CHARS),
  targetRole,
  jobDescription,
});
export type ResumeJsonInput = z.infer<typeof resumeJsonSchema>;

/** Multipart text fields (the file part is validated separately). */
export const resumeFormFieldsSchema = z.strictObject({
  text: z.string().trim().max(MAX_RESUME_TEXT_CHARS).optional(),
  targetRole,
  jobDescription,
});
export type ResumeFormFields = z.infer<typeof resumeFormFieldsSchema>;

export const RESUME_FORM_FIELD_NAMES = ["file", "text", "targetRole", "jobDescription"] as const;

export const resumeIdSchema = z.uuid();

/** Flatten Zod issues into the API's { field: message } map. */
export function resumeFieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "request";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

/* ------------------------------------------------------------------ */
/* PDF extraction                                                      */
/* ------------------------------------------------------------------ */

export interface ExtractedPdf {
  text: string;
  pageCount: number;
  truncated: boolean;
}

/** True when the bytes start with the %PDF magic header. */
export function hasPdfMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 // F
  );
}

/**
 * Extract text server-side with unpdf. Throws on unreadable/corrupt PDFs;
 * the caller turns that into an honest extraction_failed response.
 * Text is normalised and capped at MAX_RESUME_TEXT_CHARS.
 */
export const MAX_RESUME_PAGES = 30;
export async function extractPdfText(bytes: Uint8Array): Promise<ExtractedPdf> {
  const proxy = await getDocumentProxy(bytes);
  if (proxy.numPages > MAX_RESUME_PAGES)
    throw new Error(`Resume PDF has too many pages (${proxy.numPages}); maximum is ${MAX_RESUME_PAGES}.`);
  const { totalPages, text } = await extractText(proxy, { mergePages: true });
  const normalised = normaliseResumeText(text);
  return {
    text: normalised.slice(0, MAX_RESUME_TEXT_CHARS),
    pageCount: totalPages,
    truncated: normalised.length > MAX_RESUME_TEXT_CHARS,
  };
}

export function normaliseResumeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function resumeTextProblem(text: string): string | null {
  const words = text.split(/\s+/).filter(Boolean).length;
  if (text.length < MIN_RESUME_CHARS || words < MIN_RESUME_WORDS) {
    return "We could not read enough text from this resume. If it is a scanned image PDF, paste the resume text instead.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Deterministic analysis                                              */
/* ------------------------------------------------------------------ */

export type ResumeSectionKey =
  "contact" | "education" | "skills" | "projects" | "experience" | "certifications";

export interface ResumeSectionCheck {
  present: boolean;
  detail: string;
}

export interface JdMatch {
  provided: boolean;
  /** 0–100, or null when no job description (or no keywords) was given. */
  matchPercent: number | null;
  matchedKeywords: string[];
  missingKeywords: string[];
  totalKeywords: number;
}

export interface ResumeReport {
  atsEstimate: number;
  atsLabel: string;
  disclaimer: string;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  missingSkills: string[];
  suggestedProjects: string[];
  sections: Record<ResumeSectionKey, ResumeSectionCheck>;
  jdMatch: JdMatch;
  detectedSkills: string[];
  quantifiedBullets: number;
  totalBullets: number;
  missingInfo: string[];
  formattingIssues: string[];
  wordCount: number;
  /** How the estimate was built, so the number is never a black box. */
  scoreBreakdown: { label: string; points: number; maxPoints: number }[];
  aiNarrative: string;
  demo: boolean;
}

/** Known skills with aliases; canonical name is what we report. */
const SKILL_ALIASES: Record<string, string[]> = {
  JavaScript: ["javascript", "js"],
  TypeScript: ["typescript", "ts"],
  React: ["react", "react.js", "reactjs"],
  "Next.js": ["next.js", "nextjs"],
  "Node.js": ["node.js", "nodejs", "node"],
  "Express.js": ["express.js", "expressjs", "express"],
  HTML: ["html", "html5"],
  CSS: ["css", "css3"],
  Tailwind: ["tailwind", "tailwind css"],
  Python: ["python"],
  Java: ["java"],
  "C++": ["c++"],
  "C#": ["c#"],
  C: ["c language", "programming in c"],
  Go: ["golang"],
  Rust: ["rust"],
  PHP: ["php"],
  Ruby: ["ruby"],
  Kotlin: ["kotlin"],
  Swift: ["swift"],
  Dart: ["dart"],
  Flutter: ["flutter"],
  "React Native": ["react native"],
  Android: ["android"],
  SQL: ["sql"],
  MySQL: ["mysql"],
  PostgreSQL: ["postgresql", "postgres"],
  MongoDB: ["mongodb", "mongo"],
  Redis: ["redis"],
  Firebase: ["firebase"],
  Supabase: ["supabase"],
  "REST APIs": ["rest api", "rest apis", "restful"],
  GraphQL: ["graphql"],
  Git: ["git"],
  GitHub: ["github"],
  Docker: ["docker"],
  Kubernetes: ["kubernetes", "k8s"],
  AWS: ["aws", "amazon web services"],
  Azure: ["azure"],
  GCP: ["gcp", "google cloud"],
  Linux: ["linux"],
  "Data Structures": ["data structures", "dsa"],
  Algorithms: ["algorithms"],
  OOP: ["oop", "object oriented", "object-oriented"],
  DBMS: ["dbms"],
  "Operating Systems": ["operating systems"],
  "Machine Learning": ["machine learning", "ml models"],
  "Deep Learning": ["deep learning"],
  "Data Analysis": ["data analysis", "data analytics"],
  Pandas: ["pandas"],
  NumPy: ["numpy"],
  "scikit-learn": ["scikit-learn", "sklearn"],
  TensorFlow: ["tensorflow"],
  PyTorch: ["pytorch"],
  Excel: ["excel", "ms excel"],
  "Power BI": ["power bi"],
  Tableau: ["tableau"],
  Figma: ["figma"],
  "UI/UX": ["ui/ux", "ui design", "ux design"],
  Testing: ["unit testing", "jest", "pytest", "selenium", "testing"],
  "CI/CD": ["ci/cd", "continuous integration"],
  Agile: ["agile", "scrum"],
  "Spring Boot": ["spring boot", "spring"],
  Django: ["django"],
  Flask: ["flask"],
  FastAPI: ["fastapi"],
  Laravel: ["laravel"],
  ".NET": [".net", "asp.net"],
  Angular: ["angular"],
  Vue: ["vue", "vue.js", "vuejs"],
  Redux: ["redux"],
  Vite: ["vite"],
  Webpack: ["webpack"],
  Sass: ["sass", "scss"],
  Bootstrap: ["bootstrap"],
  "Material UI": ["material ui", "mui"],
  Prisma: ["prisma"],
  Kafka: ["kafka"],
  Spark: ["apache spark", "spark"],
  Hadoop: ["hadoop"],
  PowerPoint: ["powerpoint"],
  Communication: ["communication"],
  Leadership: ["leadership"],
  "Problem Solving": ["problem solving", "problem-solving"],
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsPhrase(haystackLower: string, phrase: string): boolean {
  // Word-ish boundaries that still allow c++, c#, .net, node.js.
  const pattern = new RegExp(`(^|[^a-z0-9+#.])${escapeRegExp(phrase)}([^a-z0-9+#]|$)`, "i");
  return pattern.test(haystackLower);
}

/** Skills from the known list that appear in the text (canonical names). */
export function extractSkills(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const [canonical, aliases] of Object.entries(SKILL_ALIASES)) {
    if (aliases.some((alias) => containsPhrase(lower, alias))) found.push(canonical);
  }
  return found;
}

/** Skills a target role typically expects (for missing-skill guidance). */
function expectedSkillsForRole(targetRole: string): string[] {
  const role = targetRole.toLowerCase();
  if (/front.?end|react|ui developer|web developer/.test(role))
    return ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Git", "REST APIs", "Tailwind"];
  if (/back.?end|api developer|server/.test(role))
    return [
      "Node.js",
      "REST APIs",
      "SQL",
      "PostgreSQL",
      "Git",
      "Docker",
      "Testing",
      "Data Structures",
    ];
  if (/full.?stack/.test(role))
    return ["JavaScript", "React", "Node.js", "REST APIs", "SQL", "Git", "TypeScript", "Docker"];
  if (/data analyst|business analyst|analytics/.test(role))
    return ["SQL", "Excel", "Python", "Data Analysis", "Power BI", "Tableau", "Communication"];
  if (/data scien|machine learning|ml engineer|ai engineer|artificial/.test(role))
    return [
      "Python",
      "Machine Learning",
      "Pandas",
      "NumPy",
      "SQL",
      "scikit-learn",
      "Data Analysis",
      "Git",
    ];
  if (/devops|cloud|sre|platform/.test(role))
    return ["Linux", "Docker", "Kubernetes", "AWS", "CI/CD", "Git", "Python"];
  if (/android|mobile|flutter|ios/.test(role))
    return ["Kotlin", "Flutter", "REST APIs", "Git", "Firebase", "Data Structures"];
  if (/ui\/ux|ux|product design|graphic/.test(role))
    return ["Figma", "UI/UX", "HTML", "CSS", "Communication"];
  if (/qa|test|quality/.test(role)) return ["Testing", "SQL", "Java", "Python", "Git", "Agile"];
  if (/java/.test(role))
    return ["Java", "Spring Boot", "SQL", "Data Structures", "OOP", "Git", "REST APIs"];
  if (/python/.test(role))
    return ["Python", "Django", "REST APIs", "SQL", "Git", "Data Structures", "Testing"];
  return ["Data Structures", "Git", "SQL", "Problem Solving", "OOP", "REST APIs", "Communication"];
}

const SECTION_HEADINGS: Record<Exclude<ResumeSectionKey, "contact">, RegExp> = {
  education: /^\s*(education|academic background|academics|qualifications)\b/im,
  skills: /^\s*(technical skills|skills|skill set|technologies|tech stack|core competencies)\b/im,
  projects: /^\s*(projects|personal projects|academic projects|key projects)\b/im,
  experience:
    /^\s*(experience|work experience|internships?|professional experience|employment|work history)\b/im,
  certifications: /^\s*(certifications?|certificates|courses|achievements|accomplishments)\b/im,
};

const SECTION_SIGNALS: Record<Exclude<ResumeSectionKey, "contact">, RegExp> = {
  education:
    /\b(b\.?tech|b\.?e\.?|m\.?tech|bca|mca|b\.?sc|m\.?sc|diploma|university|college|institute|school|degree|cgpa|percentage)\b/i,
  skills: /\b(skills?|technologies|proficient|tech stack)\b/i,
  projects: /\b(project|built|developed|github\.com)\b/i,
  experience: /\b(intern(ship)?|worked|experience|employed|freelance)\b/i,
  certifications: /\b(certif\w*|coursera|udemy|nptel|aws certified|google certified)\b/i,
};

const JD_STOPWORDS = new Set(
  "the and for with you your our are will have has this that from who can all any per etc job work team role years year experience required requirements skills knowledge ability strong good excellent using use used including include includes responsibilities candidate looking join help build working day days".split(
    " ",
  ),
);

function jdKeywords(jobDescription: string): string[] {
  const skills = extractSkills(jobDescription);
  if (skills.length >= 3) return skills.slice(0, 25);
  // Fallback: frequent meaningful terms from the JD itself.
  const counts = new Map<string, number>();
  for (const token of jobDescription.toLowerCase().match(/[a-z][a-z+#.]{2,}/g) ?? []) {
    if (JD_STOPWORDS.has(token)) continue;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  const frequent = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term)
    .slice(0, 15);
  return [...new Set([...skills, ...frequent])].slice(0, 25);
}

export interface DeterministicAnalysis {
  atsEstimate: number;
  atsLabel: string;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  missingSkills: string[];
  suggestedProjects: string[];
  sections: Record<ResumeSectionKey, ResumeSectionCheck>;
  jdMatch: JdMatch;
  detectedSkills: string[];
  quantifiedBullets: number;
  totalBullets: number;
  missingInfo: string[];
  formattingIssues: string[];
  wordCount: number;
  scoreBreakdown: { label: string; points: number; maxPoints: number }[];
}

export function analyseResumeDeterministic(args: {
  text: string;
  targetRole?: string;
  jobDescription?: string;
  pageCount?: number | null;
}): DeterministicAnalysis {
  const text = normaliseResumeText(args.text);
  const lower = text.toLowerCase();
  const targetRole = (args.targetRole ?? "").trim();
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const hasEmail = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text);
  const hasPhone = /(?:\+?\d[\d\s-]{8,}\d)/.test(text.replace(/[^\d+\s-]/g, " "));
  const hasLinkedIn = /linkedin\.com/i.test(text);
  const hasGitHub = /github\.com/i.test(text);
  const hasPortfolio = /(portfolio|vercel\.app|netlify\.app|https?:\/\/)/i.test(text);
  const hasYear = /\b(19|20)\d{2}\b/.test(text);
  const detectedSkills = extractSkills(text);

  const sections = {} as Record<ResumeSectionKey, ResumeSectionCheck>;
  const contactBits = [
    hasEmail ? "email" : null,
    hasPhone ? "phone" : null,
    hasLinkedIn ? "LinkedIn" : null,
    hasGitHub ? "GitHub" : null,
  ].filter(Boolean) as string[];
  sections.contact = {
    present: hasEmail || hasPhone,
    detail: contactBits.length
      ? `Found: ${contactBits.join(", ")}`
      : "No email or phone number detected",
  };
  (Object.keys(SECTION_HEADINGS) as (keyof typeof SECTION_HEADINGS)[]).forEach((key) => {
    const heading = SECTION_HEADINGS[key].test(text);
    const signal = key === "skills" ? detectedSkills.length >= 3 : SECTION_SIGNALS[key].test(text);
    sections[key] = {
      present: heading || signal,
      detail: heading
        ? "Section heading found"
        : signal
          ? key === "skills"
            ? `${detectedSkills.length} known skills detected in the text`
            : "Related content found, but no clear heading"
          : "Not detected",
    };
  });

  // Bullets + quantification.
  const bulletLines = lines.filter((line) => /^[-*•·▪◦]\s+/.test(line) || /^\d+[.)]\s+/.test(line));
  const quantifiedPattern =
    /(\d+\s?%|\b\d{2,}\b|₹|\$|\b\d+\s?(users|students|requests|ms|seconds|minutes|hours|days|projects|members|records|downloads|views)\b|\b(improved|reduced|increased|saved|grew|cut)\b[^.\n]*\d)/i;
  const quantifiedBullets = bulletLines.filter((line) => quantifiedPattern.test(line)).length;
  const quantifiedLines = lines.filter((line) => quantifiedPattern.test(line)).length;

  // Job-description keyword match.
  const jd = (args.jobDescription ?? "").trim();
  let jdMatch: JdMatch = {
    provided: false,
    matchPercent: null,
    matchedKeywords: [],
    missingKeywords: [],
    totalKeywords: 0,
  };
  if (jd) {
    const keywords = jdKeywords(jd);
    const matched = keywords.filter((keyword) => {
      const aliases = SKILL_ALIASES[keyword];
      return aliases
        ? aliases.some((alias) => containsPhrase(lower, alias))
        : containsPhrase(lower, keyword.toLowerCase());
    });
    jdMatch = {
      provided: true,
      matchPercent: keywords.length ? Math.round((matched.length / keywords.length) * 100) : null,
      matchedKeywords: matched,
      missingKeywords: keywords.filter((keyword) => !matched.includes(keyword)),
      totalKeywords: keywords.length,
    };
  }

  // Missing skills: JD gaps first, then role expectations.
  const expected = expectedSkillsForRole(targetRole);
  const missingFromRole = expected.filter((skill) => !detectedSkills.includes(skill));
  const missingSkills = [
    ...jdMatch.missingKeywords.filter((keyword) => keyword in SKILL_ALIASES),
    ...missingFromRole,
  ]
    .filter((skill, index, all) => all.indexOf(skill) === index)
    .slice(0, 10);

  const missingInfo: string[] = [];
  if (!hasEmail) missingInfo.push("Email address");
  if (!hasPhone) missingInfo.push("Phone number");
  if (!hasLinkedIn) missingInfo.push("LinkedIn profile link");
  if (!hasGitHub && !hasPortfolio) missingInfo.push("GitHub or portfolio link");
  if (!hasYear) missingInfo.push("Dates / years (education or project timelines)");
  if (!sections.education.present) missingInfo.push("Education details");
  if (quantifiedLines === 0) missingInfo.push("Quantified results (numbers, %, scale)");

  const formattingIssues: string[] = [];
  if (wordCount > 950)
    formattingIssues.push(
      "Very long — most student resumes work best at 450–800 words (1 page, 2 at most)",
    );
  if (wordCount < 220)
    formattingIssues.push(
      "Quite short — add project detail, skills and results so screeners see enough evidence",
    );
  if (args.pageCount != null && args.pageCount > 2)
    formattingIssues.push(`Runs to ${args.pageCount} pages — aim for 1–2 pages`);
  if (bulletLines.length === 0)
    formattingIssues.push(
      "No bullet points detected — bullets are far easier to scan than paragraphs",
    );
  const longLines = lines.filter((line) => line.length > 200).length;
  if (longLines >= 3)
    formattingIssues.push("Several very long lines — break dense paragraphs into short bullets");
  const capsWords = text.match(/\b[A-Z]{4,}\b/g)?.length ?? 0;
  if (capsWords > 25) formattingIssues.push("A lot of ALL-CAPS text — keep caps for headings only");
  if (text.includes("�"))
    formattingIssues.push(
      "Some characters could not be read — check the PDF exports clean text (avoid image-only text)",
    );
  if (!hasYear)
    formattingIssues.push("No years/dates detected — add timelines for education and projects");

  const strengths: string[] = [];
  const presentSections = (Object.entries(sections) as [ResumeSectionKey, ResumeSectionCheck][])
    .filter(([, check]) => check.present)
    .map(([key]) => key);
  if (presentSections.length >= 5)
    strengths.push(
      `Covers ${presentSections.length} of 6 core sections (${presentSections.join(", ")})`,
    );
  if (detectedSkills.length >= 8)
    strengths.push(
      `${detectedSkills.length} recognisable skills detected: ${detectedSkills.slice(0, 8).join(", ")}`,
    );
  else if (detectedSkills.length >= 4)
    strengths.push(`Clear skill signals: ${detectedSkills.join(", ")}`);
  if (quantifiedBullets >= 3)
    strengths.push(
      `${quantifiedBullets} bullet points carry numbers/results — exactly what screeners look for`,
    );
  if (hasGitHub || hasLinkedIn)
    strengths.push(
      `Proof links present (${[hasGitHub && "GitHub", hasLinkedIn && "LinkedIn"].filter(Boolean).join(" + ")})`,
    );
  if (jdMatch.matchPercent != null && jdMatch.matchPercent >= 60)
    strengths.push(`Matches ${jdMatch.matchPercent}% of the job description keywords`);
  if (wordCount >= 350 && wordCount <= 900)
    strengths.push("Length is in the healthy range for a student resume");
  if (strengths.length === 0)
    strengths.push("You have a starting draft to build on — the fixes below are quick wins");

  const weaknesses: string[] = [];
  (Object.entries(sections) as [ResumeSectionKey, ResumeSectionCheck][]).forEach(([key, check]) => {
    if (!check.present) weaknesses.push(`No ${key} section detected`);
  });
  if (bulletLines.length > 0 && quantifiedBullets === 0)
    weaknesses.push("Bullets describe tasks but none quantify impact (numbers, %, scale)");
  if (detectedSkills.length < 4)
    weaknesses.push(
      "Few recognisable skills detected — name your tools and technologies explicitly",
    );
  if (jdMatch.matchPercent != null && jdMatch.matchPercent < 50)
    weaknesses.push(
      `Only ${jdMatch.matchPercent}% of job-description keywords appear in the resume`,
    );
  if (missingInfo.length >= 3)
    weaknesses.push(`Missing basics: ${missingInfo.slice(0, 3).join(", ")}`);
  if (weaknesses.length === 0)
    weaknesses.push("No major structural gaps — focus on sharper, quantified bullets");

  const improvements: string[] = [];
  if (!sections.projects.present)
    improvements.push(
      "Add a Projects section: 2–3 projects with what you built, the stack, and a live/GitHub link",
    );
  if (quantifiedBullets < 3)
    improvements.push(
      "Rewrite bullets as action + task + tools + result, e.g. “Built X with React, used by 120 students”",
    );
  if (missingSkills.length)
    improvements.push(
      `Close the top skill gaps for ${targetRole || "your target role"}: ${missingSkills.slice(0, 4).join(", ")} — only list them once you have genuinely used them`,
    );
  if (!hasLinkedIn || (!hasGitHub && !hasPortfolio))
    improvements.push(
      "Add LinkedIn and GitHub/portfolio links in the header so recruiters can verify your work in one click",
    );
  if (!sections.certifications.present)
    improvements.push(
      "Add certifications or relevant coursework if you have them (NPTEL, Coursera, etc.)",
    );
  if (!sections.experience.present)
    improvements.push(
      "Add experience — internships, freelance, open source, or college tech-club work all count",
    );
  if (jdMatch.missingKeywords.length)
    improvements.push(
      `Mirror the job description's language where it is honestly true: ${jdMatch.missingKeywords.slice(0, 5).join(", ")}`,
    );
  improvements.push(
    "Keep one clean column, standard headings and a text-based PDF so screening software can parse it",
  );

  const projectIdeas: Record<string, string> = {
    React:
      "A responsive React dashboard that consumes a real public API, deployed with a live link",
    TypeScript: "Rebuild a past project in TypeScript with strict types and tests",
    "Node.js": "A Node.js + Express REST API with auth, validation and a deployed database",
    SQL: "A SQL-backed mini app (e.g. expense tracker) with joins, aggregations and a schema diagram",
    Python: "A Python automation or data-cleaning tool that solves a real campus problem",
    "Machine Learning":
      "An end-to-end ML project: dataset, model, evaluation metrics and a simple demo UI",
    Docker: "Containerise an existing project with Docker and document the one-command run",
    AWS: "Deploy a full-stack app on AWS free tier and write up the architecture",
    Testing: "Add a Jest/Pytest suite to an existing project and show coverage in the README",
    "REST APIs": "Design and document a REST API (OpenAPI) with pagination, errors and auth",
    Figma: "A Figma case study: research, wireframes and a clickable prototype for a campus app",
    Flutter: "A Flutter app published as an APK with screenshots and a short demo video",
    Java: "A Java + Spring Boot CRUD service with a database and unit tests",
    "Power BI": "A Power BI dashboard from a public dataset with 3–4 insight callouts",
    Excel: "An Excel analysis workbook with pivot tables and charts answering a real question",
  };
  const suggestedProjects = missingSkills
    .map((skill) => projectIdeas[skill])
    .filter((idea): idea is string => Boolean(idea))
    .slice(0, 3);
  if (suggestedProjects.length < 3) {
    suggestedProjects.push(
      `One portfolio project aimed squarely at ${targetRole || "your target role"}, with a README that explains decisions and results`,
    );
  }

  /* ATS estimate: transparent weighted heuristic (see scoreBreakdown). */
  const sectionPoints = presentSections.length * 5; // max 30
  const skillPoints = Math.round(Math.min(detectedSkills.length, 10) * 1.5); // max 15
  const quantifiedPoints =
    bulletLines.length === 0
      ? Math.min(quantifiedLines, 3) * 2
      : Math.round((Math.min(quantifiedBullets / Math.max(bulletLines.length, 1), 0.6) / 0.6) * 15);
  const structurePoints =
    (bulletLines.length >= 5 ? 6 : bulletLines.length >= 1 ? 3 : 0) +
    (hasYear ? 2 : 0) +
    (hasGitHub || hasLinkedIn || hasPortfolio ? 2 : 0); // max 10
  const lengthPoints =
    wordCount >= 350 && wordCount <= 900 ? 10 : wordCount >= 220 && wordCount <= 1100 ? 6 : 3; // max 10
  const matchPoints =
    jdMatch.matchPercent != null
      ? Math.round((jdMatch.matchPercent / 100) * 20) // max 20 with a JD
      : Math.round(
          ((expected.length - missingFromRole.length) / Math.max(expected.length, 1)) * 20,
        ); // role-skill coverage otherwise
  const scoreBreakdown = [
    { label: "Core sections present", points: sectionPoints, maxPoints: 30 },
    { label: "Recognisable skills", points: skillPoints, maxPoints: 15 },
    { label: "Quantified bullets", points: quantifiedPoints, maxPoints: 15 },
    { label: "Structure (bullets, dates, links)", points: structurePoints, maxPoints: 10 },
    { label: "Length", points: lengthPoints, maxPoints: 10 },
    {
      label: jdMatch.provided ? "Job-description keyword match" : "Target-role skill coverage",
      points: matchPoints,
      maxPoints: 20,
    },
  ];
  const atsEstimate = Math.max(
    0,
    Math.min(
      100,
      scoreBreakdown.reduce((sum, part) => sum + part.points, 0),
    ),
  );
  const atsLabel =
    atsEstimate >= 80
      ? "Strong"
      : atsEstimate >= 65
        ? "Solid"
        : atsEstimate >= 50
          ? "Developing"
          : "Needs work";

  return {
    atsEstimate,
    atsLabel,
    strengths,
    weaknesses,
    improvements: [...new Set(improvements)].slice(0, 8),
    missingSkills,
    suggestedProjects: [...new Set(suggestedProjects)].slice(0, 4),
    sections,
    jdMatch,
    detectedSkills,
    quantifiedBullets,
    totalBullets: bulletLines.length,
    missingInfo,
    formattingIssues,
    wordCount,
    scoreBreakdown,
  };
}

/** Merge deterministic checks with the AI narrative into the stored report. */
export function buildResumeReport(args: {
  deterministic: DeterministicAnalysis;
  aiNarrative: string;
  demo: boolean;
}): ResumeReport {
  return {
    ...args.deterministic,
    disclaimer: ATS_DISCLAIMER,
    aiNarrative: args.aiNarrative,
    demo: args.demo,
  };
}
