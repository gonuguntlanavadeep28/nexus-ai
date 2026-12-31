import { env } from "@/lib/env";

/**
 * Central site identity — rename the product here (name/tagline) and
 * metadata, robots, sitemap, OG image and JSON-LD follow.
 */
export const site = {
  name: "NEXUS AI",
  tagline: "Student to Hired",
  description:
    "Free AI career platform for Indian college students: AI mentor, resume analyser, interview preparation, career roadmap and honest, source-verified college research.",
  url: env.NEXT_PUBLIC_APP_URL.replace(/\/$/, ""),
  locale: "en_IN",
  keywords: [
    "AI career platform for students India",
    "AI mentor for college students",
    "resume analyser for freshers",
    "interview preparation AI",
    "college research India verified data",
    "career roadmap for B.Tech students",
    "placement preparation platform",
    "skill gap analysis students",
  ],
} as const;
