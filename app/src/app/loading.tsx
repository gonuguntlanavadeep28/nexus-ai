import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-16" role="status" aria-label="Loading">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-6 h-16 w-3/4" />
      <Skeleton className="mt-4 h-4 w-1/2" />
      <Skeleton className="mt-10 h-64 w-full rounded-lg" />
    </main>
  );
}
