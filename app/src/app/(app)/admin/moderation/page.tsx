import { ModerationClient } from "@/components/phase08/moderation";
export default function ModerationPage() {
  return (<>
    <p className="meta !text-lime">/ Moderation</p>
    <h1 className="mt-3 text-5xl font-semibold tracking-tight text-ink">Report queue</h1>
    <p className="mt-3 max-w-2xl text-grey">Admins act as moderators. Every action is written to the audit log.</p>
    <div className="mt-8"><ModerationClient /></div>
  </>);
}
