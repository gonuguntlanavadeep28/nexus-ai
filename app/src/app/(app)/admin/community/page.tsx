import { AdminCommunity } from "@/components/phase10/admin";
export const metadata = { title: "Community moderation — NEXUS AI" };
export default function AdminCommunityPage() {
  return (<>
    <h1 className="text-5xl font-semibold tracking-tight text-ink">Community moderation</h1>
    <p className="mt-4 max-w-2xl text-grey">Remove or restore discussion posts, comments and interview experiences. Every action is audit-logged.</p>
    <div className="mt-10"><AdminCommunity /></div>
  </>);
}
