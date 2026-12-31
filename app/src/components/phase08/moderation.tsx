"use client";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { api } from "./shared";

interface Report { id: string; target_type: string; target_id: string; reason: string;
  details: string | null; status: string; created_at: string }
export function ModerationClient() {
  const [rows, setRows] = React.useState<Report[]>([]);
  const [error, setError] = React.useState("");
  const load = React.useCallback(async () => {
    try { const d = await api("/api/v1/admin/reports"); setRows(d.reports); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  }, []);
  React.useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  async function act(reportId: string, action: string) {
    try { await api("/api/v1/admin/reports", { method: "POST", body: JSON.stringify({ reportId, action }) });
      toast.success("Moderation action recorded"); load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }
  if (error) return <EmptyState title="Moderation unavailable" description={error} />;
  if (!rows.length) return <EmptyState title="No reports" description="The moderation queue is empty." />;
  return <div className="grid gap-4">{rows.map((r) => (
    <Card key={r.id}>
      <div className="flex flex-wrap gap-2">
        <Badge variant="chip">{r.target_type}</Badge><Badge variant="outline">{r.reason}</Badge>
        <Badge variant={r.status === "open" ? "unverified" : "sample"}>{r.status}</Badge>
        <span className="ml-auto text-xs text-grey">{new Date(r.created_at).toLocaleString("en-IN")}</span>
      </div>
      <p className="mt-3 text-sm text-body">{r.details ?? "No details provided."}</p>
      <p className="mt-1 font-mono text-xs text-grey">Target {r.target_id}</p>
      {r.status === "open" && <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" onClick={() => act(r.id, "dismiss")}>Dismiss</Button>
        <Button size="sm" variant="ghost" onClick={() => act(r.id, "remove_content")}>Remove content</Button>
        <Button size="sm" variant="ghost" onClick={() => act(r.id, "restore_content")}>Restore content</Button>
      </div>}
    </Card>))}</div>;
}
