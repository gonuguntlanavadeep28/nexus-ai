"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Mic,
  Route,
  Users,
  MessageSquareText,
  Settings,
  UserRound,
} from "lucide-react";
import { Logo } from "./logo";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/auth/actions";
import { NotificationBell } from "@/components/phase10/notifications";

/**
 * Authenticated student shell (Operate mode): persistent slim nav, sidebar on
 * desktop, bottom nav on mobile, current page marked. Module links are shell
 * placeholders for later phases (Colleges) — disabled with an honest
 * label rather than pretending to work. Phase 07 enables Mentor and the
 * AI hub deep-links (Roadmap/Interviews/Resume). Motion: page fade only.
 */
const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, enabled: true },
  { href: "/discussions", label: "Discuss", icon: MessageSquareText, enabled: true },
  { href: "/mentor", label: "Mentor", icon: MessagesSquare, enabled: true },
  { href: "/roadmap", label: "Roadmap", icon: Route, enabled: true },
  { href: "/colleges", label: "Colleges", icon: Building2, enabled: true },
  { href: "/community", label: "Community", icon: Users, enabled: true },
  { href: "/interviews", label: "Interviews", icon: Mic, enabled: true },
  { href: "/resume", label: "Resume", icon: FileText, enabled: true },
];

function AppShell({
  children,
  configured,
  userName,
  userEmail,
}: {
  children: React.ReactNode;
  configured: boolean;
  userName: string | null;
  userEmail: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion();
  // Optimistic pending tab: highlight moves the instant a tab is tapped,
  // instead of waiting for the server page (felt like "not responding").
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);
  // Prefetch every main tab when the browser is idle so taps are instant.
  React.useEffect(() => {
    const run = () => nav.forEach((e) => { try { router.prefetch(e.href); } catch { /* prefetch is best-effort */ } });
    const ric = window.requestIdleCallback?.bind(window);
    if (ric) { const id = ric(run); return () => window.cancelIdleCallback?.(id); }
    const id = window.setTimeout(run, 600);
    return () => window.clearTimeout(id);
  }, [router]);
  // Track the query string so /ai?tab=… nav entries highlight individually
  // (useSearchParams would force a Suspense boundary around the shell).
  const search = React.useSyncExternalStore(
    (onChange) => {
      window.addEventListener("popstate", onChange);
      return () => window.removeEventListener("popstate", onChange);
    },
    () => window.location.search,
    () => "",
  );
  void pathname; // re-render on navigation re-reads the snapshot above

  const item = (entry: (typeof nav)[number], mobile = false) => {
    const Icon = entry.icon;
    const [entryPath, entryQuery] = entry.href.split("?");
    const active =
      entry.enabled &&
      (pendingHref && pendingHref.split('?')[0] !== pathname ? pendingHref === entry.href
        : pathname === entryPath && (!entryQuery || search === `?${entryQuery}`));
    const classes = cn(
      "flex touch-manipulation select-none items-center gap-3 rounded-pill text-[15px] transition-[background-color,color,transform] duration-150 active:scale-[0.96]",
      mobile
        ? "min-h-[52px] min-w-[68px] shrink-0 snap-start flex-col justify-center gap-1 px-2 text-[10px] tracking-tight"
        : "min-h-12 px-5",
      active
        ? "bg-ink font-semibold text-[#0a0a0a]"
        : entry.enabled
          ? "text-body hover:bg-white/[0.05] hover:text-ink"
          : "cursor-not-allowed text-grey-2",
    );
    if (!entry.enabled) {
      return (
        <Tooltip key={entry.label}>
          <TooltipTrigger asChild>
            <span aria-disabled="true" tabIndex={0} className={classes}>
              <Icon className="size-5 shrink-0" aria-hidden />
              {entry.label}
              {!mobile ? <span className="meta ml-auto !text-[9px]">Soon</span> : null}
            </span>
          </TooltipTrigger>
          <TooltipContent>Arrives in a later phase</TooltipContent>
        </Tooltip>
      );
    }
    return (
      <Link
        key={entry.label}
        href={entry.href}
        prefetch={true}
        onClick={() => setPendingHref(entry.href)}
        aria-current={active ? "page" : undefined}
        className={classes}
      >
        <Icon className="size-5 shrink-0" aria-hidden />
        {entry.label}
        {pendingHref === entry.href && pathname !== entryPath ? (
          <span aria-hidden className="size-1.5 animate-ping rounded-full bg-lime" />
        ) : null}
      </Link>
    );
  };

  return (
    <div data-mode="app" className="min-h-svh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-pill focus:bg-lime focus:px-5 focus:py-3 focus:font-semibold focus:text-on-lime"
      >
        Skip to content
      </a>
      {/* topbar */}
      <header className="sticky top-0 z-40 border-b border-hairline-soft bg-bg/88 backdrop-blur-md">
        <div className="mx-auto flex min-h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8">
          <Logo />
          <div className="flex items-center gap-3">
            {!configured ? (
              <Badge variant="sample" className="hidden sm:inline-flex">
                Accounts not connected yet
              </Badge>
            ) : null}
            {configured ? <NotificationBell /> : null}
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Account menu"
                className="grid size-11 place-items-center rounded-full border border-hairline bg-card-2 text-sm font-semibold text-ink transition-colors hover:border-white/35"
              >
                {(userName ?? "S").trim().charAt(0).toUpperCase() || "S"}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{userName ?? "Student account"}{userEmail ? ` · ${userEmail}` : ""}</DropdownMenuLabel>
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <UserRound aria-hidden /> Edit profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem disabled>
                  <Settings aria-hidden /> Settings — later phase
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {configured ? (
                  <DropdownMenuItem asChild>
                    <form action={signOut}>
                      <button type="submit" className="flex w-full items-center gap-2">
                        <LogOut aria-hidden /> Sign out
                      </button>
                    </form>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link href="/">
                      <LogOut aria-hidden /> Back to site
                    </Link>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* desktop sidebar */}
        <aside className="sticky top-[72px] hidden h-[calc(100svh-72px)] w-64 shrink-0 border-r border-hairline-soft px-4 py-8 lg:block">
          <nav aria-label="Student" className="flex flex-col gap-1.5">
            {nav.map((entry) => item(entry))}
          </nav>
          <p className="mt-10 px-5 text-sm leading-relaxed text-grey">
            {configured ? "Your private profile powers your mentor, roadmap and AI tools." : "Connect Supabase to activate accounts, mentor and AI tools."}
          </p>
        </aside>

        <motion.main
          id="main"
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 flex-1 px-5 py-10 pb-28 sm:px-8 lg:pb-14"
        >
          {children}
        </motion.main>
      </div>

      {/* mobile bottom nav */}
      <nav
        aria-label="Student"
        className="no-scrollbar fixed inset-x-3 bottom-3 z-40 flex snap-x snap-mandatory gap-1 overflow-x-auto rounded-pill border border-hairline bg-card-2/92 p-1.5 shadow-[var(--shadow-float)] backdrop-blur-md [mask-image:linear-gradient(to_right,black_92%,transparent)] lg:hidden"
      >
        {nav.map((entry) => item(entry, true))}
      </nav>
    </div>
  );
}

export { AppShell };
