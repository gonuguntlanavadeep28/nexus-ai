import { ModerationClient } from "@/components/phase08/moderation";
export const metadata = { title: "Report management — NEXUS AI" };
export default function AdminReportsPage() {
  return (<>
    <h1 className="text-5xl font-semibold tracking-tight text-ink">Report management</h1>
    <p className="mt-4 max-w-2xl text-grey">
      Unified queue: discussion posts, comments and interview experiences.
      Resolving a report notifies the reporter and the content author in-app.
    </p>
    <div className="mt-10"><ModerationClient /></div>
  </>);
}
