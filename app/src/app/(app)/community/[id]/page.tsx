import Link from "next/link";
import { ExperienceDetailClient } from "@/components/phase08/experience-detail";
export default async function ExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (<>
    <Link href="/community" className="text-sm text-grey hover:text-ink">← Interview community</Link>
    <div className="mt-6"><ExperienceDetailClient id={id} /></div>
  </>);
}
