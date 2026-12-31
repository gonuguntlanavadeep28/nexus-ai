import Link from "next/link";
import { CompareClient } from "@/components/phase08/colleges";
export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const ids = ((await searchParams).ids ?? "").split(",").filter(Boolean);
  return (<>
    <Link href="/colleges" className="text-sm text-grey hover:text-ink">← All colleges</Link>
    <h1 className="mt-4 text-5xl font-semibold tracking-tight text-ink">Compare colleges</h1>
    <p className="mt-3 max-w-2xl text-grey">Side by side, sourced facts only. Missing official data stays “Information not verified”.</p>
    <div className="mt-8"><CompareClient ids={ids} /></div>
  </>);
}
