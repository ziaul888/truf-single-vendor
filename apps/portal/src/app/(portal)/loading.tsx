import { SkeletonBlock } from "@/components/portal/loading/skeleton-block";
import { SkeletonLine } from "@/components/portal/loading/skeleton-line";

// Fallback while a portal page the router hasn't prefetched renders. Every route has
// its own matching loading.tsx; this generic skeleton mirrors a page (hero block,
// heading and rows) instead of flashing an empty viewport.
export default function PortalLoading() {
  return (
    <div role="status" aria-label="Loading the portal" className="page-loading portal-safe-x mx-auto max-w-7xl py-4 sm:px-6 sm:py-8 lg:px-8">
      <SkeletonBlock className="h-56 w-full rounded-2xl sm:h-72" />
      <SkeletonLine className="mt-6 h-8 w-64 max-w-full" />
      <SkeletonLine className="mt-2 w-96 max-w-full" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="rounded-2xl border bg-card p-4">
            <SkeletonBlock className="h-24 w-full rounded-xl" />
            <SkeletonLine className="mt-3 w-40 max-w-full" />
            <SkeletonLine className="mt-1 w-28 max-w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
