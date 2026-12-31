import { NotificationsClient } from "@/components/phase10/notifications";
export const metadata = { title: "Notifications — NEXUS AI" };
export default function NotificationsPage() {
  return (<>
    <p className="meta !text-lime">/ Notifications</p>
    <h1 className="mt-3 text-5xl font-semibold tracking-tight text-ink">
      What needs your <em className="font-serif font-normal italic">attention</em>.
    </h1>
    <p className="mt-4 max-w-2xl text-grey">
      Comments, replies, likes, moderation updates and learning reminders.
      In-app only for now — no email is sent yet.
    </p>
    <div className="mt-10"><NotificationsClient /></div>
  </>);
}
