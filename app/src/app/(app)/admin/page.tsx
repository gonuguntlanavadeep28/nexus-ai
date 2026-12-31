import { AdminOverview } from "@/components/phase10/admin";
export const metadata = { title: "Admin — NEXUS AI" };
export default function AdminPage() {
  return (<>
    <h1 className="text-5xl font-semibold tracking-tight text-ink">
      Platform <em className="font-serif font-normal italic">overview</em>.
    </h1>
    <p className="mt-4 max-w-2xl text-grey">
      Real database aggregates — users, content, colleges, reports and AI usage.
      Every admin action is audit-logged.
    </p>
    <div className="mt-10"><AdminOverview /></div>
  </>);
}
