"use client";
import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { api, selectCls, textareaCls } from "@/components/phase08/shared";

const inputCls =
  "min-h-12 w-full rounded-pill border border-hairline bg-card px-5 text-[15px] text-ink outline-none placeholder:text-grey-2 focus:border-lime/70";

function useLoad<T>(path: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState("");
  const load = React.useCallback(async () => {
    try { setData(await api(path)); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to load"); }
  }, [path]);
  React.useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  return { data, error, load };
}

export function AdminNav() {
  const links = [
    ["/admin", "Overview"], ["/admin/users", "Users"], ["/admin/colleges", "Colleges"],
    ["/admin/reports", "Reports"], ["/admin/community", "Community"],
    ["/admin/moderation", "Interview moderation"],
  ] as const;
  return (
    <nav aria-label="Admin" className="mb-8 flex flex-wrap gap-2">
      {links.map(([href, label]) => (
        <Link key={href} href={href}
          className="inline-flex min-h-11 items-center rounded-pill border border-hairline px-5 text-sm text-body hover:border-lime/60 hover:text-ink">
          {label}
        </Link>
      ))}
    </nav>
  );
}

interface Overview {
  stats: Record<string, number | null>;
  recentActions: { id: string; action: string; target_type: string; created_at: string }[];
}
const STAT_LABELS: [string, string][] = [
  ["users", "Users"], ["admins", "Admins"], ["suspended", "Suspended"],
  ["posts", "Discussion posts"], ["questions", "Questions"], ["experiences", "Interview experiences"],
  ["comments", "Comments"], ["collegesPublished", "Colleges published"], ["colleges", "Colleges total"],
  ["openReports", "Open reports"], ["aiToday", "AI calls today (IST)"], ["aiTotal", "AI calls total"],
  ["notifications", "Notifications"],
];
export function AdminOverview() {
  const { data, error } = useLoad<Overview>("/api/v1/admin/overview");
  if (error) return <EmptyState title="Admin overview unavailable" description={error} />;
  if (!data) return <p className="text-grey">Loading analytics…</p>;
  return (
    <div className="grid gap-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STAT_LABELS.map(([key, label]) => (
          <Card key={key}>
            <p className="meta">{label}</p>
            <p className="mt-2 text-4xl font-semibold text-ink">{data.stats[key] ?? "—"}</p>
          </Card>
        ))}
      </div>
      <section>
        <h2 className="text-2xl font-semibold text-ink">Recent admin actions (audit log)</h2>
        <div className="mt-4 grid gap-3">
          {data.recentActions.length ? data.recentActions.map((a) => (
            <Card key={a.id} className="py-4">
              <span className="font-mono text-sm text-lime">{a.action}</span>
              <span className="text-grey"> · {a.target_type} · {new Date(a.created_at).toLocaleString("en-IN")}</span>
            </Card>
          )) : <EmptyState title="No admin actions yet" description="Every admin action will be logged here." />}
        </div>
      </section>
    </div>
  );
}

interface AdminUser {
  id: string; display_name: string; role: string; status: string;
  created_at: string; onboardingComplete: boolean;
}
export function AdminUsers() {
  const [q, setQ] = React.useState("");
  const { data, error, load } = useLoad<{ users: AdminUser[] }>(
    `/api/v1/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`,
  );
  async function act(userId: string, action: string) {
    try {
      await api("/api/v1/admin/users", { method: "POST", body: JSON.stringify({ userId, action }) });
      toast.success("User updated — action audit-logged"); load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }
  return (
    <div className="grid gap-4">
      <p className="text-grey">
        Personal information is minimised: no email, marks or skills are shown here.
      </p>
      <label className="sr-only" htmlFor="user-search">Search users by display name</label>
      <input id="user-search" className={inputCls} placeholder="Search by display name…"
        value={q} onChange={(e) => setQ(e.target.value)} />
      {error ? <EmptyState title="Users unavailable" description={error} />
        : !data ? <p className="text-grey">Loading users…</p>
        : !data.users.length ? <EmptyState title="No users found" />
        : data.users.map((u) => (
          <Card key={u.id}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold text-ink">{u.display_name}</span>
              <Badge variant={u.role === "admin" ? "lime" : "chip"}>{u.role}</Badge>
              <Badge variant={u.status === "active" ? "sample" : "unverified"}>{u.status}</Badge>
              <Badge variant="outline">{u.onboardingComplete ? "Onboarded" : "Onboarding pending"}</Badge>
              <span className="ml-auto text-xs text-grey">
                Joined {new Date(u.created_at).toLocaleDateString("en-IN")}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {u.role !== "admin"
                ? <Button size="sm" variant="ghost" onClick={() => act(u.id, "promote")}>Promote to admin</Button>
                : <Button size="sm" variant="ghost" onClick={() => act(u.id, "demote")}>Demote to student</Button>}
              {u.status === "active"
                ? <Button size="sm" variant="ghost" onClick={() => act(u.id, "suspend")}>Suspend</Button>
                : <Button size="sm" variant="ghost" onClick={() => act(u.id, "reactivate")}>Reactivate</Button>}
            </div>
          </Card>
        ))}
    </div>
  );
}

interface AdminCollege {
  id: string; name: string; slug: string; city: string; state: string; type: string;
  source_url: string; source_name: string | null; last_verified_at: string;
  academic_year: string | null; is_published: boolean;
}
export function AdminColleges() {
  const { data, error, load } = useLoad<{ colleges: AdminCollege[] }>("/api/v1/admin/colleges");
  const [form, setForm] = React.useState({
    name: "", slug: "", city: "", state: "", type: "other", websiteUrl: "",
    overview: "", sourceUrl: "", sourceName: "", lastVerifiedAt: new Date().toISOString().slice(0, 10),
    academicYear: "", isPublished: false,
  });
  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("/api/v1/admin/colleges", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          websiteUrl: form.websiteUrl || null,
          overview: form.overview || null,
          academicYear: form.academicYear || null,
        }),
      });
      toast.success("College created — action audit-logged"); load();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
  }
  async function togglePublish(c: AdminCollege) {
    try {
      await api("/api/v1/admin/colleges", {
        method: "PATCH", body: JSON.stringify({ id: c.id, isPublished: !c.is_published }),
      });
      toast.success(c.is_published ? "Unpublished" : "Published"); load();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
  }
  const field = (label: string, key: keyof typeof form, required = true) => (
    <label className="grid gap-1.5 text-sm text-grey">{label}
      <input className={inputCls} required={required} value={String(form[key])}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );
  return (
    <div className="grid gap-8">
      <Card>
        <h2 className="text-xl font-semibold text-ink">Add college (source required)</h2>
        <p className="mt-1 text-sm text-grey">
          Every factual record needs an official source URL, source name and verification
          date. Unverified fields stay “Information not verified” — never guess.
        </p>
        <form onSubmit={create} className="mt-5 grid gap-3 sm:grid-cols-2">
          {field("Name", "name")}{field("Slug", "slug")}{field("City", "city")}{field("State", "state")}
          <label className="grid gap-1.5 text-sm text-grey">Type
            <select className={selectCls} value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {["iit", "nit", "iiit", "government", "private", "deemed", "polytechnic", "other"]
                .map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          {field("Official website URL", "websiteUrl", false)}
          {field("Source URL (official)", "sourceUrl")}
          {field("Source name", "sourceName")}
          <label className="grid gap-1.5 text-sm text-grey">Verification date
            <input type="date" className={inputCls} required value={form.lastVerifiedAt}
              onChange={(e) => setForm({ ...form, lastVerifiedAt: e.target.value })} />
          </label>
          {field("Academic year (optional)", "academicYear", false)}
          <label className="grid gap-1.5 text-sm text-grey sm:col-span-2">Overview (optional, sourced)
            <textarea className={textareaCls} rows={3} value={form.overview}
              onChange={(e) => setForm({ ...form, overview: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm text-body">
            <input type="checkbox" checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
            Publish immediately
          </label>
          <div><Button size="plain" type="submit">Create college</Button></div>
        </form>
      </Card>
      {error ? <EmptyState title="Colleges unavailable" description={error} />
        : !data ? <p className="text-grey">Loading colleges…</p>
        : (
          <div className="grid gap-4">
            {data.colleges.map((c) => (
              <Card key={c.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-semibold text-ink">{c.name}</span>
                  <Badge variant="chip">{c.type}</Badge>
                  <Badge variant={c.is_published ? "sample" : "unverified"}>
                    {c.is_published ? "Published" : "Unpublished"}
                  </Badge>
                  <span className="ml-auto text-xs text-grey">{c.city}, {c.state}</span>
                </div>
                <p className="mt-2 text-xs text-grey">
                  Source: <a className="text-lime hover:underline" href={c.source_url} target="_blank" rel="noreferrer">
                    {c.source_name ?? "Official source"}</a>
                  {c.academic_year ? <> · {c.academic_year}</> : null} · verified {c.last_verified_at}
                </p>
                <div className="mt-4">
                  <Button size="sm" variant="ghost" onClick={() => togglePublish(c)}>
                    {c.is_published ? "Unpublish" : "Publish"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
    </div>
  );
}

interface ContentRow { id: string; status: string; authorName: string; created_at: string;
  title?: string; body?: string; company?: string; role?: string }
export function AdminCommunity() {
  const { data, error, load } = useLoad<{
    posts: ContentRow[]; comments: ContentRow[]; experiences: ContentRow[];
  }>("/api/v1/admin/content");
  async function act(targetType: string, targetId: string, action: string) {
    try {
      await api("/api/v1/admin/content", {
        method: "POST", body: JSON.stringify({ targetType, targetId, action }),
      });
      toast.success("Moderation action recorded"); load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }
  if (error) return <EmptyState title="Community moderation unavailable" description={error} />;
  if (!data) return <p className="text-grey">Loading content…</p>;
  const section = (title: string, rows: ContentRow[], targetType: string,
    label: (r: ContentRow) => string) => (
    <section key={title}>
      <h2 className="text-2xl font-semibold text-ink">{title}</h2>
      <div className="mt-4 grid gap-3">
        {rows.length ? rows.map((r) => (
          <Card key={r.id} className="py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-ink">{label(r)}</span>
              <Badge variant={r.status === "published" ? "sample" : "unverified"}>{r.status}</Badge>
              <span className="ml-auto text-xs text-grey">
                {r.authorName} · {new Date(r.created_at).toLocaleDateString("en-IN")}
              </span>
            </div>
            <div className="mt-3 flex gap-2">
              {r.status === "published"
                ? <Button size="sm" variant="ghost" onClick={() => act(targetType, r.id, "remove")}>Remove</Button>
                : <Button size="sm" variant="ghost" onClick={() => act(targetType, r.id, "restore")}>Restore</Button>}
            </div>
          </Card>
        )) : <EmptyState title={`No ${title.toLowerCase()} yet`} />}
      </div>
    </section>
  );
  return (
    <div className="grid gap-10">
      {section("Discussion posts", data.posts, "post", (r) => r.title ?? "Post")}
      {section("Comments", data.comments, "comment", (r) => (r.body ?? "").slice(0, 100))}
      {section("Interview experiences", data.experiences, "experience",
        (r) => `${r.company ?? ""} — ${r.role ?? ""}`)}
    </div>
  );
}
