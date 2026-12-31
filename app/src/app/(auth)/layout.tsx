import { Logo } from "@/components/layout/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="frame flex min-h-[calc(100svh-24px)] flex-col">
      <header className="gutter-x flex items-center justify-between py-6">
        <Logo subline />
        <p className="meta hidden sm:block">India — Campus to career</p>
      </header>
      <main className="gutter-x flex flex-1 items-center justify-center py-14">{children}</main>
      <footer className="gutter-x flex flex-wrap justify-between gap-3 border-t border-hairline-soft py-6">
        <p className="meta">© 2026 Nexus AI · Foundation</p>
        <p className="meta">No noise. Just direction.</p>
      </footer>
    </div>
  );
}
