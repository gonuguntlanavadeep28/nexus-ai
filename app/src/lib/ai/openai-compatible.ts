/**
 * OpenAICompatibleProvider — one adapter for every OpenAI-compatible
 * chat-completions endpoint: Ollama (local, no key), Groq, Gemini's
 * OpenAI-compatibility layer, OpenRouter, OpenAI itself, etc.
 * See docs/AI_SETUP.md for env examples.
 *
 * Server-only: the API key comes from server env, is sent only to the
 * configured provider, and is never logged or returned to the client.
 * No call is ever made unless the factory (config.ts) sees a configured
 * base URL + model (key required except for localhost endpoints).
 */
import { AiError } from "./types";
import type { AiCompletionRequest, AiCompletionResult, AiProvider } from "./types";

export interface OpenAiCompatibleConfig {
  baseUrl: string;
  apiKey?: string;
  model: string;
  /** Display name for usage/metadata (never the key). */
  providerName?: string;
  timeoutMs?: number;
  /** Injectable for tests; defaults to global fetch. */
  fetchImpl?: typeof fetch;
  /** Injectable backoff sleep for tests. */
  sleepImpl?: (ms: number) => Promise<void>;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const RETRY_BACKOFF_MS = 700;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: { content?: string | Array<{ type?: string; text?: string }> };
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  model?: string;
}

function extractContent(payload: ChatCompletionResponse): string {
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("");
  }
  return "";
}

export class OpenAICompatibleProvider implements AiProvider {
  readonly name: string;
  readonly model: string;
  readonly demo = false;
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleepImpl: (ms: number) => Promise<void>;

  constructor(config: OpenAiCompatibleConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.apiKey = config.apiKey?.trim() || undefined;
    this.model = config.model;
    this.name = config.providerName?.trim() || "openai-compatible";
    this.timeoutMs = Math.min(Math.max(config.timeoutMs ?? DEFAULT_TIMEOUT_MS, 1_000), 120_000);
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.sleepImpl = config.sleepImpl ?? sleep;
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResult> {
    const started = Date.now();
    // One retry on 429/5xx (transient provider pressure), then give up
    // gracefully — never loop against a struggling provider.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const outcome = await this.attempt(request);
      if (outcome.ok) {
        return { ...outcome.result, latencyMs: Date.now() - started };
      }
      const retryable = outcome.error.code === "rate_limited" || outcome.retryable5xx;
      if (!retryable || attempt === 1) throw outcome.error;
      await this.sleepImpl(RETRY_BACKOFF_MS * (attempt + 1));
    }
    throw new AiError("provider_unavailable");
  }

  private async attempt(
    request: AiCompletionRequest,
  ): Promise<
    | { ok: true; result: Omit<AiCompletionResult, "latencyMs"> }
    | { ok: false; error: AiError; retryable5xx: boolean }
  > {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model: this.model,
          messages: request.messages,
          temperature: 0.4,
          max_tokens: 1800,
        }),
      });

      if (response.status === 429) {
        return { ok: false, error: new AiError("rate_limited"), retryable5xx: false };
      }
      if (response.status >= 500) {
        return {
          ok: false,
          error: new AiError("provider_unavailable"),
          retryable5xx: true,
        };
      }
      if (!response.ok) {
        // 400/401/403/404 etc: misconfiguration or bad request. Never echo
        // the provider body (it may contain account details) to the client.
        console.warn(`[ai] provider returned HTTP ${response.status} for feature ${request.feature}`);
        return { ok: false, error: new AiError("provider_unavailable"), retryable5xx: false };
      }

      let payload: ChatCompletionResponse;
      try {
        payload = (await response.json()) as ChatCompletionResponse;
      } catch {
        return { ok: false, error: new AiError("invalid_output"), retryable5xx: false };
      }
      const content = extractContent(payload).trim();
      if (!content) {
        return { ok: false, error: new AiError("invalid_output"), retryable5xx: false };
      }
      return {
        ok: true,
        result: {
          content,
          provider: this.name,
          model: typeof payload.model === "string" && payload.model ? payload.model : this.model,
          demo: false,
          promptTokens:
            typeof payload.usage?.prompt_tokens === "number" ? payload.usage.prompt_tokens : null,
          completionTokens:
            typeof payload.usage?.completion_tokens === "number"
              ? payload.usage.completion_tokens
              : null,
        },
      };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return { ok: false, error: new AiError("timeout"), retryable5xx: false };
      }
      // Network/DNS/TLS failure: provider unreachable.
      console.warn(
        `[ai] provider request failed for feature ${request.feature}: ${
          error instanceof Error ? error.name : "unknown error"
        }`,
      );
      return { ok: false, error: new AiError("provider_unavailable"), retryable5xx: false };
    } finally {
      clearTimeout(timer);
    }
  }
}
