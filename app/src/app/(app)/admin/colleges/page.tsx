import { AdminColleges } from "@/components/phase10/admin";
export const metadata = { title: "Admin colleges — NEXUS AI" };
export default function AdminCollegesPage() {
  return (<>
    <h1 className="text-5xl font-semibold tracking-tight text-ink">College data</h1>
    <div className="mt-10"><AdminColleges /></div>
  </>);
}
