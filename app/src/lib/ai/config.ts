/**
 * AI provider factory + limits, from SERVER env only.
 *
 * Live mode requires AI_PROVIDER_BASE_URL + AI_PROVIDER_MODEL, plus
 * AI_PROVIDER_API_KEY for non-local endpoints (Ollama on localhost needs
 * no key). Anything less => DemoProvider: deterministic labelled samples,
 * zero cost, no paid call is ever made by accident. There are deliberately
 * NO NEXT_PUBLIC_ AI variables anywhere in this codebase.
 */
import { DemoProvider } from "./demo";
import { OpenAICompatibleProvider } from "./openai-compatible";
import type { AiProvider } from "./types";

export interface AiConfig {
  mode: "demo" | "live";
  providerName: string;
  model: string;
  dailyLimit: number;
  rateLimitPerMinute: number;
  timeoutMs: number;
}

type EnvLike = Record<string, string | undefined>;

function parsePositiveInt(value: string | undefined, fallback: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
}

export function isLocalBaseUrl(baseUrl: string): boolean {
  try {
    const { hostname } = new URL(baseUrl);
    return (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "::1" ||
      hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}

function isValidBaseUrl(baseUrl: string): boolean {
  try {
    const url = new URL(baseUrl);
    return url.protocol === "https:" || (url.protocol === "http:" && isLocalBaseUrl(baseUrl));
  } catch {
    return false;
  }
}

interface ResolvedProvider {
  provider: AiProvider;
  config: AiConfig;
}

export function resolveAiProvider(env: EnvLike = process.env): ResolvedProvider {
  const baseUrl = env.AI_PROVIDER_BASE_URL?.trim();
  const model = env.AI_PROVIDER_MODEL?.trim();
  const apiKey = env.AI_PROVIDER_API_KEY?.trim();
  const providerName = env.AI_PROVIDER_NAME?.trim();
  const timeoutMs = parsePositiveInt(env.AI_TIMEOUT_MS, 30_000, 120_000);
  const rateLimitPerMinute = parsePositiveInt(env.AI_RATE_LIMIT_PER_MINUTE, 10, 600);

  const liveConfigured = Boolean(
    baseUrl &&
      model &&
      isValidBaseUrl(baseUrl) &&
      (apiKey || isLocalBaseUrl(baseUrl)),
  );

  if (liveConfigured) {
    const provider = new OpenAICompatibleProvider({
      baseUrl: baseUrl!,
      model: model!,
      apiKey,
      providerName: providerName || (isLocalBaseUrl(baseUrl!) ? "ollama-local" : "openai-compatible"),
      timeoutMs,
    });
    return {
      provider,
      config: {
        mode: "live",
        providerName: provider.name,
        model: provider.model,
        dailyLimit: parsePositiveInt(env.AI_DAILY_LIMIT, 20, 100_000),
        rateLimitPerMinute,
        timeoutMs,
      },
    };
  }

  if (baseUrl || model || apiKey) {
    // Partial config: stay in demo rather than guessing, and say so in
    // server logs (never log the key value itself).
    console.warn(
      "[ai] partial provider config detected (need AI_PROVIDER_BASE_URL + AI_PROVIDER_MODEL, plus AI_PROVIDER_API_KEY for non-local endpoints) — running in demo mode. See docs/AI_SETUP.md.",
    );
  }

  const provider = new DemoProvider();
  return {
    provider,
    config: {
      mode: "demo",
      providerName: provider.name,
      model: provider.model,
      dailyLimit: parsePositiveInt(env.AI_DEMO_DAILY_LIMIT, 100, 100_000),
      rateLimitPerMinute,
      timeoutMs,
    },
  };
}

/** Config snapshot for the usage endpoint / UI badges (no secrets). */
export function getAiConfig(env: EnvLike = process.env): AiConfig {
  return resolveAiProvider(env).config;
}
