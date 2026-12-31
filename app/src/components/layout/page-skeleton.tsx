import { Skeleton } from "@/components/ui/skeleton";
export default function PageSkeleton({label="Loading"}:{label?:string}){
 return (<div role="status" aria-label={label} aria-busy="true" className="animate-pulse">
  <Skeleton className="h-4 w-40"/><Skeleton className="mt-6 h-14 w-3/4 max-w-xl"/>
  <Skeleton className="mt-4 h-4 w-1/2 max-w-md"/>
  <div className="mt-10 grid gap-4 sm:grid-cols-2"><Skeleton className="h-44 rounded-lg"/><Skeleton className="h-44 rounded-lg"/></div>
  <Skeleton className="mt-4 h-64 w-full rounded-lg"/>
  <span className="sr-only">{label}…</span></div>);
}
