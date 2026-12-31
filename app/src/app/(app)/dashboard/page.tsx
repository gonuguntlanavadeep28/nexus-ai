import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  Compass,
  MessagesSquare,
  Mic,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardEyebrow, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Milestones } from "@/components/profile/milestones";
import { getCurrentStudent } from "@/lib/auth/student";
import { createClient } from "@/lib/supabase/server";
import type { ActivityEventRow, LearningGoalRow } from "@/lib/supabase/types";
import {
  ACTIVITY_LABELS,
  profileCompleteness,
  recommendedProjects,
} from "@/lib/profile-insights";
import { EDUCATION_LEVELS } from "@/lib/validations/profile";

export const metadata: Metadata = { title: "Dashboard" };

const SHORTCUTS = [
  {
    label: "AI mentor",
    description: "Ask about skills, roles and next steps — saved conversations.",
    href: "/mentor",
    icon: MessagesSquare,
    badge: "Open",
  },
  {
    label: "AI hub",
    description: "Projects, skill-gap, roadmap and resume feedback in one place.",
    href: "/ai",
    icon: Sparkles,
    badge: "Open",
  },
  {
    label: "Interview preparation",
    description: "Practice questions and answer feedback for your target role.",
    href: "/interviews",
    icon: Mic,
    badge: "Open",
  },
  {
    label: "College research",
    description: "Compare colleges with sourced, dated facts.",
    href: "/colleges",
    icon: Building2,
    badge: "Open",
  },
] as const;

function ShortcutCards({ configured = true }: { configured?: boolean }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      {SHORTCUTS.map((shortcut) => {
        const Icon = shortcut.icon;
        return (
          <Card key={shortcut.label}>
            <div className="flex items-center justify-between gap-3">
              <CardEyebrow>Shortcut</CardEyebrow>
              <Badge variant={configured && shortcut.badge === "Open" ? "lime" : "sample"}>
              {configured ? shortcut.badge : "Preview"}
            </Badge>
            </div>
            <CardTitle className="mt-4 flex items-center gap-2.5">
              <Icon className="size-5 text-lime" aria-hidden />
              {shortcut.label}
            </CardTitle>
            <CardDescription className="mt-2">{shortcut.description}</CardDescription>
            <Button asChild variant="ghost" size="plain" arrow={false} className="mt-5">
              <Link href={shortcut.href}>
                Open <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Phase 06 dashboard. Every value comes from the signed-in student's own
 * RLS-governed rows — no fake data. Progress is profile completeness +
 * milestone completion (labelled as such, never an invented AI score).
 * When Supabase is not configured, an honest not-connected state renders.
 */
export default async function DashboardPage() {
  const { configured, user, profile, student, onboardingComplete } =
    await getCurrentStudent();

  if (!configured) {
    return (
      <div className="mx-auto max-w-5xl">
        <p className="eyebrow">
          <span className="text-lime" aria-hidden>
            ●
          </span>{" "}
          Student dashboard
        </p>
        <h1 className="mt-5 text-[clamp(38px,5.4vw,68px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
          Your route starts <span className="serif-accent text-[1.05em]">here</span>
          <span
            aria-hidden
            className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
          />
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-body">
          Accounts are not connected yet. Once the Supabase project is connected you can
          register, complete onboarding, and this dashboard will show your real education
          summary, skills, milestones and recommendations — no sample numbers are presented
          as your data.
        </p>
        <EmptyState
          className="mt-10"
          title="Accounts not connected yet"
          description="Preview onboarding to see what we will ask, or explore the platform first."
          action={
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/onboarding">Preview onboarding</Link>
              </Button>
              <Button asChild variant="ghost" size="plain" arrow={false}>
                <Link href="/#students">
                  <Compass className="size-4" aria-hidden /> See how it works
                </Link>
              </Button>
            </div>
          }
        />
        <div className="mt-6">
          <ShortcutCards configured={false} />
        </div>
      </div>
    );
  }

  if (!user) redirect("/login?next=/dashboard");
  if (!onboardingComplete) redirect("/onboarding");

  const supabase = await createClient();
  const [{ data: goals }, { data: activity }] = supabase
    ? await Promise.all([
        supabase
          .from("learning_goals")
          .select("*")
          .eq("user_id", user.id)
          .neq("status", "archived")
          .order("created_at", { ascending: true })
          .returns<LearningGoalRow[]>(),
        supabase
          .from("activity_events")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(6)
          .returns<ActivityEventRow[]>(),
      ])
    : [{ data: null }, { data: null }];

  const milestones = goals ?? [];
  const doneCount = milestones.filter((goal) => goal.status === "completed").length;
  const completeness = profileCompleteness(student);
  const milestoneProgress = milestones.length
    ? Math.round((doneCount / milestones.length) * 100)
    : 0;
  const firstName = (profile?.display_name ?? "Student").trim().split(/\s+/)[0];
  const educationLabel =
    EDUCATION_LEVELS.find((level) => level.value === student?.education_level)?.label ??
    "Student";
  const projects = recommendedProjects(student);

  const educationRows: [string, string][] = [
    ["Education level", educationLabel],
    ["Degree", student?.degree ?? "Not added"],
    ["Branch", student?.branch ?? "Not added"],
    ["College", student?.college_name ?? "Not added"],
    ["State", student?.state ?? "Not added"],
    [
      "Graduation year",
      student?.graduation_year ? String(student.graduation_year) : "Not added",
    ],
    [
      "SSC",
      student?.ssc_percentage !== null && student?.ssc_percentage !== undefined
        ? `${student.ssc_percentage}%`
        : "Not added",
    ],
    [
      "Intermediate",
      student?.intermediate_percentage !== null &&
      student?.intermediate_percentage !== undefined
        ? `${student.intermediate_percentage}%`
        : "Not added",
    ],
    [
      "B.Tech",
      student?.marks_value !== null && student?.marks_value !== undefined
        ? student.marks_unit === "cgpa"
          ? `${student.marks_value} CGPA`
          : `${student.marks_value}%`
        : "Not added",
    ],
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <p className="eyebrow">
        <span className="text-lime" aria-hidden>
          ●
        </span>{" "}
        Student dashboard
      </p>
      <h1 className="mt-5 text-[clamp(38px,5.4vw,68px)] leading-[0.96] font-extrabold tracking-[-0.03em] uppercase">
        Welcome, <span className="serif-accent text-[1.05em]">{firstName}</span>
        <span
          aria-hidden
          className="ml-[0.04em] inline-block size-[0.13em] rounded-full bg-lime align-baseline"
        />
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-body">
        {student?.career_goal
          ? `Your goal: ${student.career_goal}. `
          : "Your personal route from classroom to first offer. "}
        Everything below comes from your own profile.
      </p>

      {/* Career progress — profile-based, labelled honestly */}
      <Card className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardEyebrow>Career progress</CardEyebrow>
          <Badge variant="outline">Profile-based, not an AI score</Badge>
        </div>
        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          <div>
            <p className="text-4xl font-extrabold tracking-tight text-ink">{completeness}%</p>
            <p className="mt-1 text-sm text-grey">Profile completeness</p>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-pill bg-white/10"
              role="progressbar"
              aria-valuenow={completeness}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completeness"
            >
              <div className="h-full rounded-pill bg-lime" style={{ width: `${completeness}%` }} />
            </div>
            {completeness < 100 ? (
              <Button asChild variant="ghost" size="plain" arrow={false} className="mt-4">
                <Link href="/profile">Complete your profile</Link>
              </Button>
            ) : null}
          </div>
          <div>
            <p className="text-4xl font-extrabold tracking-tight text-ink">
              {doneCount}/{milestones.length}
            </p>
            <p className="mt-1 text-sm text-grey">
              Learning milestones completed ({milestoneProgress}%)
            </p>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-pill bg-white/10"
              role="progressbar"
              aria-valuenow={milestoneProgress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Milestone progress"
            >
              <div
                className="h-full rounded-pill bg-lime"
                style={{ width: `${milestoneProgress}%` }}
              />
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardEyebrow>Education summary</CardEyebrow>
          <dl className="mt-5 divide-y divide-hairline-soft">
            {educationRows.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-6 py-2.5">
                <dt className="text-sm text-grey">{label}</dt>
                <dd className="text-right text-[15px] font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <CardEyebrow>Skills overview</CardEyebrow>
          {student?.skills.length ? (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Your technical skills">
              {student.skills.map((skill) => (
                <li
                  key={skill}
                  className="inline-flex min-h-9 items-center rounded-pill border border-hairline bg-card-2 px-4 text-sm text-ink"
                >
                  {skill}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm text-grey">No skills added yet.</p>
          )}
          {student?.interests.length ? (
            <>
              <p className="meta mt-7">Career interests</p>
              <p className="mt-2 text-[15px] text-body">{student.interests.join(" · ")}</p>
            </>
          ) : null}
          {student?.preferred_roles.length ? (
            <>
              <p className="meta mt-5">Preferred roles</p>
              <p className="mt-2 text-[15px] text-body">{student.preferred_roles.join(" · ")}</p>
            </>
          ) : null}
          <Button asChild variant="ghost" size="plain" arrow={false} className="mt-6">
            <Link href="/profile">Edit skills and goals</Link>
          </Button>
        </Card>
      </div>

      <Card className="mt-6">
        <CardEyebrow>Learning milestones</CardEyebrow>
        <div className="mt-5">
          <Milestones goals={milestones} />
        </div>
      </Card>

      <div className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold tracking-tight text-ink uppercase">
            Recommended <span className="serif-accent text-[1.05em]">projects</span>
          </h2>
          <Badge variant="outline">Rule-based from your skills</Badge>
        </div>
        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {projects.map((project) => (
            <Card key={project.title}>
              <CardEyebrow>{project.matched ? "Matches your profile" : "Worth exploring"}</CardEyebrow>
              <CardTitle className="mt-3">{project.title}</CardTitle>
              <CardDescription className="mt-2">{project.description}</CardDescription>
              <p className="meta mt-4">{project.skills.join(" · ")}</p>
            </Card>
          ))}
        </div>
      </div>

      <Card className="mt-6">
          <CardEyebrow>Recent activity</CardEyebrow>
          {activity?.length ? (
            <ul className="mt-5 space-y-3">
              {activity.map((event) => (
                <li key={event.id} className="flex items-baseline justify-between gap-6">
                  <span className="text-[15px] text-ink">
                    {ACTIVITY_LABELS[event.event_type] ?? event.event_type.replaceAll("_", " ")}
                  </span>
                  <span className="meta shrink-0">
                    {new Date(event.created_at).toLocaleDateString("en-IN", {
                      timeZone: "Asia/Kolkata",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-sm leading-relaxed text-grey">
              No activity yet. Completing milestones and updating your profile will appear
              here.
            </p>
          )}
      </Card>
      <div className="mt-6">
        <ShortcutCards />
      </div>
    </div>
  );
}
