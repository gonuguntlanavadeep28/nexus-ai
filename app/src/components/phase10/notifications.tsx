"use client";
import * as React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { api } from "@/components/phase08/shared";

interface Notification {
  id: string; type: string; title: string; body: string;
  link_path: string | null; read_at: string | null; created_at: string;
}
const TYPE_LABELS: Record<string, string> = {
  comment: "Comment", reply: "Reply", like: "Like",
  moderation: "Moderation", learning_reminder: "Learning reminder",
};

/** Bell with unread count for the app shell. */
export function NotificationBell() {
  const [unread, setUnread] = React.useState(0);
  React.useEffect(() => {
    let live = true;
    api("/api/v1/notifications")
      .then((d) => { if (live) setUnread(d.unread ?? 0); })
      .catch(() => { /* honest zero pre-migration / signed out */ });
    return () => { live = false; };
  }, []);
  return (
    <Link href="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      className="relative grid size-11 place-items-center rounded-full border border-hairline bg-card-2 text-ink transition-colors hover:border-white/35">
      <Bell className="size-5" aria-hidden />
      {unread > 0 ? (
        <span className="absolute -top-1 -right-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-lime px-1 text-[11px] font-bold text-on-lime">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

export function NotificationsClient() {
  const [rows, setRows] = React.useState<Notification[]>([]);
  const [unread, setUnread] = React.useState(0);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      // Generate today's learning reminder (deduped server-side, in-app only).
      await api("/api/v1/notifications", {
        method: "POST", body: JSON.stringify({ action: "generate_reminders" }),
      }).catch(() => null);
      const d = await api("/api/v1/notifications");
      setRows(d.notifications); setUnread(d.unread); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load"); }
    setLoading(false);
  }, []);
  React.useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  async function mark(id?: string) {
    try {
      await api("/api/v1/notifications", {
        method: "POST",
        body: JSON.stringify(id ? { action: "mark_read", id } : { action: "mark_all_read" }),
      });
      load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  }

  if (error) return <EmptyState title="Notifications unavailable" description={error} />;
  if (loading) return <p className="text-grey">Loading notifications…</p>;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-grey">{unread} unread · in-app only, no email is sent yet.</p>
        {unread > 0 ? (
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => mark()}>
            Mark all read
          </Button>
        ) : null}
      </div>
      {!rows.length ? (
        <EmptyState title="No notifications yet"
          description="Comments, replies, likes, moderation updates and learning reminders will appear here." />
      ) : rows.map((n) => (
        <Card key={n.id} className={n.read_at ? "opacity-70" : "border-lime/30"}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={n.read_at ? "outline" : "sample"}>{TYPE_LABELS[n.type] ?? n.type}</Badge>
            <span className="ml-auto text-xs text-grey">{new Date(n.created_at).toLocaleString("en-IN")}</span>
          </div>
          <h3 className="mt-3 text-lg font-semibold text-ink">{n.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-grey">{n.body}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {n.link_path ? (
              <Button size="sm" variant="ghost" asChild>
                <Link href={n.link_path} onClick={() => { if (!n.read_at) mark(n.id); }}>Open</Link>
              </Button>
            ) : null}
            {!n.read_at ? (
              <Button size="sm" variant="ghost" onClick={() => mark(n.id)}>Mark read</Button>
            ) : null}
          </div>
        </Card>
      ))}
    </div>
  );
}
