import { ExperienceForm } from "@/components/phase08/community";
export default function NewExperiencePage() {
  return (<div className="mx-auto max-w-3xl">
    <p className="meta !text-lime">/ Share experience</p>
    <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink">Share your interview</h1>
    <p className="mt-3 text-grey">Help juniors prepare. Publish rounds and the questions you remember.</p>
    <div className="mt-8"><ExperienceForm /></div>
  </div>);
}
