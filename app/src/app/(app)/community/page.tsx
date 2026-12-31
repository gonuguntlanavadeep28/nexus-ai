import { CommunityClient } from "@/components/phase08/community";
export const metadata = { title: "Interview Community — NEXUS AI" };
export default function CommunityPage() {
  return (<>
    <p className="meta !text-lime">/ Interview community</p>
    <h1 className="mt-3 text-5xl font-semibold tracking-tight text-ink">Real interviews, <em className="font-serif font-normal italic">real questions</em>.</h1>
    <p className="mt-4 max-w-2xl text-grey">Experiences shared by students — rounds, questions, difficulty and honest tips. Only display names are shown; private profile details never appear.</p>
    <div className="mt-10"><CommunityClient /></div>
  </>);
}
