import Link from "next/link";
import { CollegeDetailClient } from "@/components/phase08/college-detail";
export default async function CollegePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (<>
    <Link href="/colleges" className="text-sm text-grey hover:text-ink">← All colleges</Link>
    <div className="mt-6"><CollegeDetailClient id={id} /></div>
  </>);
}
