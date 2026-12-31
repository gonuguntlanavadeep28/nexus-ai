/**
 * NEXUS AI — two-user RLS security test (Phase 06).
 *
 * Proves one student cannot read/modify another student's private rows and
 * that unauthenticated clients cannot read private data. Uses ONLY the
 * anon/publishable key + each test user's own JWT — exactly what the app
 * uses. Never put the service-role key in this script.
 *
 * Usage (after docs/SUPABASE_SETUP.md steps 1-4):
 *   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co \
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-or-publishable-key> \
 *   node scripts/test-rls.mjs
 *
 * Optional: TEST_USER_PASSWORD (default: a random-looking test password),
 * TEST_EMAIL_DOMAIN (default: gmail.com — use a domain you control if
 * your project validates email deliverability).
 *
 * Email confirmation: if your project requires confirmation, signUp returns
 * no session and this script stops with instructions. For the test, either
 * temporarily disable "Confirm email" (Authentication -> Providers -> Email)
 * or confirm both test users in the dashboard and re-run (it will sign in).
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = process.env.TEST_USER_PASSWORD ?? "NexusRlsTest!2026";
const domain = process.env.TEST_EMAIL_DOMAIN ?? "gmail.com";
const stamp = Date.now();
const emailA = `nexus-rls-a-${stamp}@${domain}`;
const emailB = `nexus-rls-b-${stamp}@${domain}`;

if (!url || !anonKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.\n" +
      "Create the Supabase project and apply migrations first: docs/SUPABASE_SETUP.md",
  );
  process.exit(2);
}

let failures = 0;
function check(name, condition, detail = "") {
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!condition) failures += 1;
}

function newClient() {
  return createClient(url, anonKey, { auth: { persistSession: false } });
}

async function makeUser(email, displayName) {
  const client = newClient();
  let { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) throw new Error(`signUp ${email}: ${error.message}`);
  if (!data.session) {
    // Maybe already registered+confirmed on a previous run: try sign-in.
    const signIn = await client.auth.signInWithPassword({ email, password });
    if (signIn.error || !signIn.data.session) {
      console.error(
        `\nNo session for ${email}: email confirmation is required by this project.\n` +
          "Either disable 'Confirm email' temporarily (Authentication -> Providers -> Email),\n" +
          "or confirm the test users in Authentication -> Users, then re-run this script.",
      );
      process.exit(2);
    }
    data = signIn.data;
  }
  return { client, user: data.user };
}

async function main() {
  console.log(`Testing RLS against ${url}\nUsers: ${emailA} / ${emailB}\n`);
  const a = await makeUser(emailA, "RLS Test A");
  const b = await makeUser(emailB, "RLS Test B");
  check("two separate test users created with sessions", a.user.id !== b.user.id);

  // Each user writes their own private student_profiles row.
  for (const [who, ssc] of [
    [a, 91.5],
    [b, 72.25],
  ]) {
    const { error } = await who.client.from("student_profiles").upsert(
      {
        user_id: who.user.id,
        education_level: "btech",
        college_name: "RLS Test College",
        state: "Telangana",
        ssc_percentage: ssc,
        skills: ["Python"],
        onboarding_completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    check(`user writes own student_profiles row (${who.user.email})`, !error, error?.message);
  }

  // Own read works.
  const ownRead = await a.client
    .from("student_profiles")
    .select("ssc_percentage")
    .eq("user_id", a.user.id)
    .maybeSingle();
  check("A can read own private row", ownRead.data?.ssc_percentage === 91.5);

  // Cross-user read blocked (RLS returns zero rows, not B's data).
  const crossRead = await a.client
    .from("student_profiles")
    .select("*")
    .eq("user_id", b.user.id);
  check(
    "A cannot read B's private row",
    !crossRead.error && (crossRead.data?.length ?? 0) === 0,
    crossRead.error?.message,
  );

  // Unfiltered list only ever returns own row.
  const listAll = await a.client.from("student_profiles").select("user_id");
  check(
    "A listing student_profiles sees only own row",
    (listAll.data ?? []).every((row) => row.user_id === a.user.id),
  );

  // Cross-user update affects zero rows; B's data unchanged afterwards.
  const crossUpdate = await a.client
    .from("student_profiles")
    .update({ ssc_percentage: 0 })
    .eq("user_id", b.user.id)
    .select();
  check(
    "A cannot update B's private row",
    (crossUpdate.data?.length ?? 0) === 0,
    crossUpdate.error?.message,
  );
  const bAfter = await b.client
    .from("student_profiles")
    .select("ssc_percentage")
    .eq("user_id", b.user.id)
    .maybeSingle();
  check("B's data unchanged after A's update attempt", bAfter.data?.ssc_percentage === 72.25);

  // Cross-user delete affects zero rows.
  const crossDelete = await a.client
    .from("student_profiles")
    .delete()
    .eq("user_id", b.user.id)
    .select();
  check("A cannot delete B's private row", (crossDelete.data?.length ?? 0) === 0);

  // Forged insert (writing a row owned by B while signed in as A) rejected.
  const forged = await a.client
    .from("learning_goals")
    .insert({ user_id: b.user.id, title: "Forged milestone" });
  check("A cannot insert rows owned by B", Boolean(forged.error), forged.error?.message);

  // Role escalation via profiles update must not stick (trigger, 0005).
  await a.client.from("profiles").update({ role: "admin" }).eq("id", a.user.id);
  const profileAfter = await a.client
    .from("profiles")
    .select("role")
    .eq("id", a.user.id)
    .maybeSingle();
  check("A cannot escalate own role to admin", profileAfter.data?.role === "student");

  // Unauthenticated client cannot read private rows.
  const anon = newClient();
  const anonRead = await anon.from("student_profiles").select("*");
  check(
    "unauthenticated cannot read private rows",
    Boolean(anonRead.error) || (anonRead.data?.length ?? 0) === 0,
    anonRead.error?.message,
  );
  const anonProfiles = await anon.from("profiles").select("*");
  check(
    "unauthenticated cannot read profiles table",
    Boolean(anonProfiles.error) || (anonProfiles.data?.length ?? 0) === 0,
  );

  // Cleanup own rows (auth users remain; delete in dashboard if desired).
  await a.client.from("student_profiles").delete().eq("user_id", a.user.id);
  await b.client.from("student_profiles").delete().eq("user_id", b.user.id);
  await a.client.auth.signOut();
  await b.client.auth.signOut();

  console.log(
    failures === 0
      ? "\nALL RLS CHECKS PASSED"
      : `\n${failures} RLS CHECK(S) FAILED — do not launch until fixed`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("RLS test crashed:", error.message);
  process.exit(1);
});
