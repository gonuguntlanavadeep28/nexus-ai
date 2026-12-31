import { CollegesClient } from "@/components/phase08/colleges";
export const metadata = { title: "College Research — NEXUS AI" };
export default function CollegesPage() {
  return (<>
    <p className="meta !text-lime">/ College research</p>
    <h1 className="mt-3 max-w-3xl text-5xl font-semibold tracking-tight text-ink sm:text-6xl">
      Colleges, with <em className="font-serif font-normal italic">sources</em>.</h1>
    <p className="mt-4 max-w-2xl leading-relaxed text-grey">
      Every fee, placement and ranking shows its source, academic year and verification date.
      Where official data is unavailable we say “Information not verified” — we never guess.</p>
    <div className="mt-10"><CollegesClient /></div>
  </>);
}
