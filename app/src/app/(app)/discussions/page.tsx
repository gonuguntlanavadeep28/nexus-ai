import { DiscussionsClient } from "@/components/phase10/discussions";
export const metadata = { title: "Discussions — NEXUS AI" };
export default function DiscussionsPage() {
  return (<>
    <p className="meta !text-lime">/ Student discussions</p>
    <h1 className="mt-3 text-5xl font-semibold tracking-tight text-ink">
      Ask. Answer. <em className="font-serif font-normal italic">Grow together</em>.
    </h1>
    <p className="mt-4 max-w-2xl text-grey">
      Discussions and Q&amp;A with fellow students — academics, placements, projects,
      higher studies and campus life. Only display names are shown; private profile
      details never appear. Interview experiences live in the Interview Community.
    </p>
    <div className="mt-10"><DiscussionsClient /></div>
  </>);
}
