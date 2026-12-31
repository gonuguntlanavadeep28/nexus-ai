/**
 * NEXUS AI — Phase 07 AI Intelligence Engine: core types.
 *
 * This module (and the whole src/lib/ai core: types, demo,
 * openai-compatible, prompts, config, service) has NO Next.js imports and
 * no external runtime dependencies, so scripts/test-ai-provider.mjs can
 * compile it with plain tsc and unit-test it against a local mock server.
 * Server-only rule: nothing in src/lib/ai may be imported by a client
 * component — provider keys live in server env only (never NEXT_PUBLIC_*).
 */

export const AI_FEATURES = [
  "mentor",
  "study",
  "programming",
  "aiml",
  "projects",
  "interview-questions",
  "interview-evaluate",
  "resume-feedback",
  "skill-gap",
  "roadmap",
] as const;

export type AiFeature = (typeof AI_FEATURES)[number];

/** Conversational modes served by POST /api/v1/ai/chat (persisted). */
export const CHAT_MODES = ["mentor", "study", "programming", "aiml"] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

/** One-shot structured tools served by POST /api/v1/ai/feature. */
export const TOOL_FEATURES = [
  "projects",
  "interview-questions",
  "interview-evaluate",
  "resume-feedback",
  "skill-gap",
  "roadmap",
] as const;
export type ToolFeature = (typeof TOOL_FEATURES)[number];

export function isAiFeature(value: unknown): value is AiFeature {
  return typeof value === "string" && (AI_FEATURES as readonly string[]).includes(value);
}

export function isChatMode(value: unknown): value is ChatMode {
  return typeof value === "string" && (CHAT_MODES as readonly string[]).includes(value);
}

export type AiDifficulty = "beginner" | "intermediate" | "advanced";

/**
 * Minimised profile context, fetched server-side from the signed-in
 * student's OWN rows only (profiles + student_profiles via RLS). Never
 * built from client-sent profile fields.
 */
export interface ProfileContext {
  name: string | null;
  educationLevel: string | null;
  degree: string | null;
  branch: string | null;
  college: string | null;
  state: string | null;
  graduationYear: number | null;
  marks: string | null;
  skills: string[];
  interests: string[];
  preferredRoles: string[];
  careerGoal: string | null;
  weeklyHours: number | null;
}

export const EMPTY_PROFILE: ProfileContext = {
  name: null,
  educationLevel: null,
  degree: null,
  branch: null,
  college: null,
  state: null,
  graduationYear: null,
  marks: null,
  skills: [],
  interests: [],
  preferredRoles: [],
  careerGoal: null,
  weeklyHours: null,
};

/** Structured user input for one AI call (already Zod-validated upstream). */
export interface AiFeatureInput {
  /** Chat message (chat modes) or free-text prompt (tools). */
  message?: string;
  topic?: string;
  targetRole?: string;
  difficulty?: AiDifficulty;
  count?: number;
  question?: string;
  answer?: string;
  resumeText?: string;
  goal?: string;
  weeklyHours?: number;
  skills?: string[];
  interests?: string[];
}

export interface AiChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiCompletionRequest {
  feature: AiFeature;
  messages: AiChatMessage[];
  profile: ProfileContext;
  input: AiFeatureInput;
}

export interface AiCompletionResult {
  content: string;
  provider: string;
  model: string;
  /** True when this is a deterministic local sample, never real AI. */
  demo: boolean;
  promptTokens: number | null;
  completionTokens: number | null;
  latencyMs: number;
}

export interface AiProvider {
  readonly name: string;
  readonly model: string;
  readonly demo: boolean;
  complete(request: AiCompletionRequest): Promise<AiCompletionResult>;
}

/** Error taxonomy shared by service layer, API routes and UI. */
export type AiErrorCode =
  | "provider_unavailable"
  | "rate_limited"
  | "quota_exceeded"
  | "timeout"
  | "invalid_output"
  | "unauthorized"
  | "validation"
  | "not_found";

export const AI_ERROR_HTTP: Record<AiErrorCode, number> = {
  provider_unavailable: 503,
  rate_limited: 429,
  quota_exceeded: 429,
  timeout: 504,
  invalid_output: 502,
  unauthorized: 401,
  validation: 400,
  not_found: 404,
};

export const AI_ERROR_MESSAGES: Record<AiErrorCode, string> = {
  provider_unavailable:
    "The AI provider is unavailable right now. Your work is saved — please try again in a few minutes.",
  rate_limited:
    "You are sending requests too quickly. Wait a minute, then try again.",
  quota_exceeded:
    "You have used today's AI limit. It resets at midnight Asia/Kolkata — your conversations stay saved.",
  timeout:
    "The AI provider took too long to respond. Please try again with a shorter request.",
  invalid_output:
    "The AI returned an unusable response, so nothing was saved. Please try again.",
  unauthorized: "Please sign in to use AI features.",
  validation: "Some fields need attention before this can run.",
  not_found: "That conversation was not found.",
};

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly httpStatus: number;
  readonly fields?: Record<string, string>;

  constructor(code: AiErrorCode, message?: string, fields?: Record<string, string>) {
    super(message ?? AI_ERROR_MESSAGES[code]);
    this.name = "AiError";
    this.code = code;
    this.httpStatus = AI_ERROR_HTTP[code];
    this.fields = fields;
  }
}
