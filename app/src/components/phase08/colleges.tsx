"use client";
import * as React from "react";
import Link from "next/link";
import { Bookmark, BookmarkCheck, GitCompareArrows, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { typeLabel, type CollegeDetail, type CollegeRow } from "@/lib/phase08/types";
import { api, selectCls, SourceLine, VerifiedBadge } from "./shared";

type ListCollege = CollegeRow & { saved: boolean; courses: string[] };
const BRANCHES = ["Computer Science", "Electronics", "Mechanical", "Civil", "Electrical", "AI", "Data Science"];
const COURSES = ["B.Tech", "Diploma", "M.Tech", "B.E."];

export function CollegesClient() {
  const [rows, setRows] = React.useState<ListCollege[]>([]);
  const [states, setStates] = React.useState<string[]>([]);
  const [q, setQ] = React.useState(""); const [state, setState] = React.useState("");
  const [branch, setBranch] = React.useState(""); const [course, setCourse] = React.useState("");
  const [type, setType] = React.useState(""); const [sort, setSort] = React.useState("name");
  const [compare, setCompare] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(true); const [error, setError] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ q, state, branch, course, type, sort });
    try {
      const d = await api(`/api/v1/colleges?${p}`);
      setRows(d.colleges); if (d.states.length) setStates((s) => [...new Set([...s, ...d.states])].sort());
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load colleges"); }
    setLoading(false);
  }, [q, state, branch, course, type, sort]);
  React.useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function toggleSave(c: ListCollege) {
    try {
      await api(`/api/v1/colleges/${c.id}/save`, { method: c.saved ? "DELETE" : "POST" });
      setRows((r) => r.map((x) => x.id === c.id ? { ...x, saved: !x.saved } : x));
      toast.success(c.saved ? "Removed from saved colleges" : "College saved");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Sign in to save colleges"); }
  }
  function toggleCompare(id: string) {
    setCompare((c) => c.includes(id) ? c.filter((x) => x !== id)
      : c.length >= 3 ? (toast.error("Compare up to 3 colleges"), c) : [...c, id]);
  }

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-[1fr_repeat(5,auto)]" role="search">
        <label className="relative">
          <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-grey" aria-hidden />
          <Input aria-label="Search colleges by name or city" placeholder="Search by name or city…"
            className="pl-12" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select aria-label="Filter by state" className={selectCls} value={state} onChange={(e) => setState(e.target.value)}>
          <option value="">All states</option>{states.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by branch" className={selectCls} value={branch} onChange={(e) => setBranch(e.target.value)}>
          <option value="">All branches</option>{BRANCHES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by course" className={selectCls} value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="">All courses</option>{COURSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select aria-label="Filter by type" className={selectCls} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {["iit", "nit", "iiit", "government", "private", "deemed", "polytechnic"].map((t) =>
            <option key={t} value={t}>{typeLabel(t)}</option>)}
        </select>
        <select aria-label="Sort colleges" className={selectCls} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Sort: Name</option><option value="state">Sort: State</option>
        </select>
      </div>

      {compare.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-pill border border-lime/40 px-5 py-3">
          <span className="text-sm text-ink">{compare.length} selected for comparison</span>
          <Button asChild size="sm"><Link href={`/colleges/compare?ids=${compare.join(",")}`}>
            <GitCompareArrows aria-hidden /> Compare now</Link></Button>
          <button className="text-sm text-grey underline" onClick={() => setCompare([])}>Clear</button>
        </div>
      )}

      <div className="mt-8">
        {loading ? <p className="text-grey" aria-live="polite">Loading colleges…</p>
        : error ? <EmptyState title="Colleges unavailable" description={error} />
        : rows.length === 0 ? <EmptyState title="No verified colleges yet"
            description="College records appear here once sourced data is applied. We never invent fees, placements or rankings — unavailable facts show as Information not verified." />
        : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((c) => (
              <Card key={c.id} className="flex flex-col gap-4 transition-colors hover:border-white/25">
                <div className="flex items-start justify-between gap-3">
                  <Badge variant="chip">{typeLabel(c.type)}</Badge>
                  <VerifiedBadge ok={Boolean(c.source_url)} />
                </div>
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-ink">
                    <Link className="hover:text-lime" href={`/colleges/${c.slug}`}>{c.name}</Link>
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-grey">
                    <MapPin className="size-4" aria-hidden /> {c.city}, {c.state}
                    {c.established_year ? <> · Est. {c.established_year}</> : null}
                  </p>
                </div>
                {c.courses.length > 0
                  ? <p className="line-clamp-2 text-sm text-body">{c.courses.slice(0, 4).join(" · ")}</p>
                  : <p className="text-sm text-unverified">Programmes: Information not verified</p>}
                <SourceLine sourceName={c.source_name} sourceUrl={c.source_url}
                  verifiedAt={c.last_verified_at} year={c.academic_year} />
                <div className="mt-auto flex flex-wrap gap-2 border-t border-hairline-soft pt-4">
                  <Button asChild size="sm" variant="ghost"><Link href={`/colleges/${c.slug}`}>View details</Link></Button>
                  <button aria-pressed={c.saved} onClick={() => toggleSave(c)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60">
                    {c.saved ? <BookmarkCheck className="size-4 text-lime" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
                    {c.saved ? "Saved" : "Save"}
                  </button>
                  <button aria-pressed={compare.includes(c.id)} onClick={() => toggleCompare(c.id)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-hairline px-4 text-sm text-ink hover:border-lime/60">
                    <GitCompareArrows className="size-4" aria-hidden /> Compare
                  </button>
                </div>
              </Card>
            ))}
          </div>}
      </div>
    </div>
  );
}

export function CompareClient({ ids }: { ids: string[] }) {
  const [rows, setRows] = React.useState<CollegeDetail[]>([]);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    Promise.all(ids.slice(0, 3).map((id) => api(`/api/v1/colleges/${id}`).then((d) => d.college)))
      .then(setRows).catch((e) => setError(e.message));
  }, [ids]);
  if (error) return <EmptyState title="Comparison unavailable" description={error} />;
  if (!rows.length) return <p className="text-grey">Loading comparison…</p>;
  const fee = (c: CollegeDetail) => c.courses.find((x) => x.total_fee_inr != null);
  const place = (c: CollegeDetail) => c.placements[0];
  const lines: [string, (c: CollegeDetail) => React.ReactNode][] = [
    ["Location", (c) => `${c.city}, ${c.state}`],
    ["Type", (c) => typeLabel(c.type)],
    ["Established", (c) => c.established_year ?? "Information not verified"],
    ["Programmes", (c) => c.courses.length ? c.courses.map((x) => x.name).join(", ") : "Information not verified"],
    ["Total fee (verified course)", (c) => fee(c) ? `₹${fee(c)!.total_fee_inr!.toLocaleString("en-IN")} — ${fee(c)!.name}` : "Information not verified"],
    ["Median package", (c) => place(c)?.median_package_inr ? `₹${place(c)!.median_package_inr!.toLocaleString("en-IN")} (${place(c)!.year})` : "Information not verified"],
    ["Highest package", (c) => place(c)?.highest_package_inr ? `₹${place(c)!.highest_package_inr!.toLocaleString("en-IN")} (${place(c)!.year})` : "Information not verified"],
    ["Ranking", (c) => c.rankings[0] ? `${c.rankings[0].body} ${c.rankings[0].category} #${c.rankings[0].rank} (${c.rankings[0].year})` : "Information not verified"],
    ["Source", (c) => <SourceLine sourceName={c.source_name} sourceUrl={c.source_url} verifiedAt={c.last_verified_at} />],
  ];
  return (
    <div className="overflow-x-auto rounded-md border border-hairline-soft">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-hairline">
          <th className="p-5 text-grey">Compare</th>
          {rows.map((c) => <th key={c.id} className="p-5 text-lg text-ink">
            <Link className="hover:text-lime" href={`/colleges/${c.slug}`}>{c.name}</Link></th>)}
        </tr></thead>
        <tbody>{lines.map(([label, fn]) => (
          <tr key={label} className="border-b border-hairline-soft align-top">
            <th className="p-5 font-medium text-grey">{label}</th>
            {rows.map((c) => <td key={c.id} className="p-5 text-body">{fn(c)}</td>)}
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}
