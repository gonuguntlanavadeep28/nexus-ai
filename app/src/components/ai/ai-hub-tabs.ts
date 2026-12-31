/** AI hub tab ids — shared by the server page (?tab= validation) and the
 * client hub component. Kept out of the "use client" module so the
 * server component can import the value safely. */
export const AI_HUB_TABS = [
  "projects",
  "interview-questions",
  "interview-evaluate",
  "resume-feedback",
  "skill-gap",
  "roadmap",
] as const;
export type AiHubTab = (typeof AI_HUB_TABS)[number];
