import { AdminNav } from "@/components/phase10/admin";
import { EmptyState } from "@/components/ui/states";
import { getCurrentStudent } from "@/lib/auth/student";

/**
 * Admin area: role is resolved server-side from the profiles table using the
 * session — never from anything the browser sends. Non-admins get a clear
 * 403-style page; every admin API re-checks independently.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { configured, user, profile } = await getCurrentStudent();
  if (configured && user && profile?.role !== "admin") {
    return (
      <EmptyState
        title="Admins only"
        description="This area is restricted to authorised administrators. Your role is checked server-side on every page and API."
      />
    );
  }
  return (
    <>
      <p className="meta !text-lime">/ Administration</p>
      <AdminNav />
      {children}
    </>
  );
}
