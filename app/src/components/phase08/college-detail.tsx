"use client";
import * as React from "react";
import { Bookmark, BookmarkCheck, ExternalLink, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { inr, NOT_VERIFIED, typeLabel, type CollegeDetail } from "@/lib/phase08/types";
import { api, SourceLine, VerifiedBadge } from "./shared";

interface Eligibility { label: string; reasons: string[]; disclaimer: string }

export function CollegeDetailClient({ id }: { id: string }) {
  const [c, setC] = React.useState<CollegeDetail | null>(null);
  const [elig, setElig] = React.useState<Eligibility | null>(null);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    api(`/api/v1/colleges/${id}`).then((d) => { setC(d.college); setElig(d.eligibility); })
      .catch((e) => setError(e.message));
  }, [id]);
  if (error) return <EmptyState title="College not found" description={error} />;
  if (!c) return <p className="text-grey">Loading college…</p>;

  async function toggleSave() {
    try {
      await api(`/api/v1/colleges/${c!.id}/save`, { method: c!.saved ? "DELETE" : "POST" });
      setC({ ...c!, saved: !c!.saved });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Sign in to save"); }
  }
  const section = (title: string, children: React.ReactNode) => (
    <section className="mt-10">
      <h2 className="text-3xl font-semibold tracking-tight text-ink">{title}</h2>
      <div className="mt-5 grid gap-4">{children}</div>
    </section>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="chip">{typeLabel(c.type)}</Badge><VerifiedBadge ok={Boolean(c.source_url)} />
        <button aria-pressed={c.saved} onClick={toggleSave}
          className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-5 text-sm text-ink hover:border-lime/60">
          {c.saved ? <BookmarkCheck className="size-4 text-lime" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
          {c.saved ? "Saved" : "Save college"}
        </button>
      </div>
      <h1 className="mt-5 max-w-4xl text-5xl font-semibold tracking-tight text-ink sm:text-6xl">{c.name}</h1>
      <p className="mt-3 flex items-center gap-2 text-grey"><MapPin className="size-4" aria-hidden />
        {c.city}, {c.state}{c.established_year ? <> · Established {c.established_year}</> : null}
        {c.accreditation ? <> · {c.accreditation}</> : null}</p>
      {c.overview ? <p className="mt-5 max-w-3xl leading-relaxed text-body">{c.overview}</p>
        : <p className="mt-5 text-unverified">Overview: {NOT_VERIFIED}</p>}
      <div className="mt-4 flex flex-wrap gap-4">
        <SourceLine sourceName={c.source_name} sourceUrl={c.source_url} verifiedAt={c.last_verified_at} year={c.academic_year} />
        {c.website_url && <a className="inline-flex items-center gap-1 text-sm text-lime hover:underline"
          href={c.website_url} target="_blank" rel="noreferrer">Official website <ExternalLink className="size-4" aria-hidden /></a>}
      </div>

      {elig && <Card className="mt-10 border-lime/30">
        <p className="meta !text-lime">Eligibility estimate</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">{elig.label}</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-body">
          {elig.reasons.map((r) => <li key={r}>{r}</li>)}
        </ul>
        <p className="mt-3 text-xs text-grey">{elig.disclaimer}</p>
      </Card>}

      {section("Programmes, fees & admission", c.courses.length ? c.courses.map((x) => (
        <Card key={x.id}>
          <div className="flex flex-wrap justify-between gap-3">
            <h3 className="text-xl font-semibold text-ink">{x.name}</h3>
            <VerifiedBadge ok={x.total_fee_inr != null || Boolean(x.eligibility)} />
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-grey">Total tuition fee</dt><dd className="mt-1 text-ink">{inr(x.total_fee_inr)}</dd></div>
            <div><dt className="text-grey">Duration</dt><dd className="mt-1 text-ink">{x.duration_years ? `${x.duration_years} years` : NOT_VERIFIED}</dd></div>
            <div><dt className="text-grey">Minimum marks</dt><dd className="mt-1 text-ink">{x.min_marks_percent != null ? `${x.min_marks_percent}%` : NOT_VERIFIED}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-body"><span className="text-grey">Admission requirements: </span>
            {x.eligibility ?? NOT_VERIFIED}</p>
          {x.fee_notes && <p className="mt-2 text-sm text-grey">{x.fee_notes}</p>}
          <div className="mt-4"><SourceLine sourceName={x.source_name} sourceUrl={x.source_url}
            verifiedAt={x.last_verified_at} year={x.academic_year} /></div>
        </Card>
      )) : <EmptyState title={NOT_VERIFIED} description="No verified programmes, fees or admission requirements are stored for this college yet." />)}

      {section("Placement statistics", c.placements.length ? c.placements.map((x) => (
        <Card key={x.id}>
          <h3 className="text-xl font-semibold text-ink">Placements {x.year}</h3>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-grey">Median package</dt><dd className="mt-1 text-ink">{inr(x.median_package_inr)}</dd></div>
            <div><dt className="text-grey">Highest package</dt><dd className="mt-1 text-ink">{inr(x.highest_package_inr)}</dd></div>
            <div><dt className="text-grey">Placed</dt><dd className="mt-1 text-ink">{x.placement_percent != null ? `${x.placement_percent}%` : NOT_VERIFIED}</dd></div>
          </dl>
          {x.notes && <p className="mt-3 text-sm text-grey">{x.notes}</p>}
          <div className="mt-4"><SourceLine sourceName={x.source_name} sourceUrl={x.source_url} verifiedAt={x.last_verified_at} year={x.year} /></div>
        </Card>
      )) : <EmptyState title={NOT_VERIFIED} description="No official placement statistics are stored for this college yet. We do not copy aggregator numbers." />)}

      {section("Rankings", c.rankings.length ? c.rankings.map((x) => (
        <Card key={x.id} className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg text-ink">{x.body} · {x.category} · <strong>#{x.rank}</strong> ({x.year})</p>
          <SourceLine sourceName={x.source_name} sourceUrl={x.source_url} verifiedAt={x.last_verified_at} year={x.year} />
        </Card>
      )) : <EmptyState title={NOT_VERIFIED} description="No verified ranking is stored for this college yet." />)}
    </div>
  );
}
