import { AdminUsers } from "@/components/phase10/admin";
export const metadata = { title: "Admin users — NEXUS AI" };
export default function AdminUsersPage() {
  return (<>
    <h1 className="text-5xl font-semibold tracking-tight text-ink">User management</h1>
    <div className="mt-10"><AdminUsers /></div>
  </>);
}
