import Link from "next/link";
import { Logo } from "@/components/layout/logo";
/** Public Operate shell for guest college browsing. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-mode="app" className="min-h-svh">
      <header className="sticky top-0 z-40 border-b border-hairline-soft bg-bg/88 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8">
          <Logo />
          <nav aria-label="Public" className="flex items-center gap-5 text-sm">
            <Link className="text-body hover:text-ink" href="/colleges">Colleges</Link>
            <Link className="text-body hover:text-ink" href="/community">Community</Link>
            <Link className="rounded-pill border border-hairline px-5 py-2.5 text-ink hover:border-lime/60" href="/login">Sign in</Link>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14">{children}</main>
    </div>
  );
}
