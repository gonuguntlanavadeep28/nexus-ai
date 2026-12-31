/** Client-side shapes for /api/v1/ai/* responses (no secrets, ever). */

export interface AiUsage {
  mode: "demo" | "live";
  provider: string;
  model: string;
  used: number;
  limit: number;
  remaining: number;
  resetsAt: string;
  meteringAvailable?: boolean;
  meteringRecorded?: boolean;
}

export interface AiApiError {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

export class AiClientError extends Error {
  readonly code: string;
  readonly fields?: Record<string, string>;
  constructor(error: AiApiError) {
    super(error.message);
    this.code = error.code;
    this.fields = error.fields;
  }
}

export async function aiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: AiApiError })
    | null;
  if (!response.ok || !payload) {
    throw new AiClientError(
      payload?.error ?? {
        code: "provider_unavailable",
        message: "Something went wrong. Please try again.",
      },
    );
  }
  return payload;
}

export const DEMO_BADGE_TEXT = "Demo mode — connect a provider for live AI";
