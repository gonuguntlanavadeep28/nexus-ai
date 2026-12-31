"use client";
import { Badge } from "@/components/ui/badge";
import { NOT_VERIFIED } from "@/lib/phase08/types";

export function SourceLine({ sourceName, sourceUrl, verifiedAt, year }: {
  sourceName?: string | null; sourceUrl?: string | null; verifiedAt?: string | null; year?: string | number | null;
}) {
  if (!sourceUrl) return <p className="text-xs text-unverified">{NOT_VERIFIED}</p>;
  return (
    <p className="text-xs text-grey">
      Source: <a className="text-lime underline-offset-4 hover:underline" href={sourceUrl}
        target="_blank" rel="noreferrer">{sourceName ?? "Official source"}</a>
      {year ? <> · {year}</> : null}
      {verifiedAt ? <> · verified {verifiedAt}</> : null}
    </p>
  );
}
export function VerifiedBadge({ ok }: { ok: boolean }) {
  return ok ? <Badge variant="sample">Verified source</Badge>
    : <Badge variant="unverified">{NOT_VERIFIED}</Badge>;
}
export async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message ?? `Request failed (${res.status})`);
  return data;
}
export const selectCls = "min-h-12 rounded-pill border border-hairline bg-card px-4 text-[15px] text-ink outline-none focus:border-lime/70";
export const textareaCls = "w-full rounded-md border border-hairline bg-card px-5 py-4 text-[15px] text-ink outline-none placeholder:text-grey-2 focus:border-lime/70";
