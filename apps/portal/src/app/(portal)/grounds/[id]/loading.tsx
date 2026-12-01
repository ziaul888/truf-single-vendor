import { SkeletonBlock } from "@/components/portal/loading/skeleton-block";
import { SkeletonLine } from "@/components/portal/loading/skeleton-line";

// Mirrors GroundDetailFrame: breadcrumb, gallery, heading, sticky slot picker and details.
export default function GroundDetailLoading() {
  return (
    <div role="status" aria-label="Loading ground details" className="page-loading portal-safe-x mx-auto max-w-7xl py-4 sm:px-6 sm:py-8 lg:px-8">
      <SkeletonLine className="mb-3 h-4 w-48 max-w-full" />
      <div className="grid min-w-0 grid-cols-1 gap-x-10 gap-y-4 sm:gap-y-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          <SkeletonBlock className="h-56 w-full rounded-2xl md:h-80 lg:h-96" />
          <div className="mt-4">
            <SkeletonLine className="h-9 w-72 max-w-full" />
            <SkeletonLine className="mt-2 w-96 max-w-full" />
            <SkeletonLine className="mt-1 w-56 max-w-full" />
          </div>
        </div>
        <aside className="min-w-0 lg:col-start-2 lg:row-span-2">
          <div className="rounded-2xl border bg-card p-4">
            <SkeletonLine className="h-6 w-32" />
            <div className="mt-4 flex items-center gap-2">
              <SkeletonBlock className="size-11 shrink-0 rounded-full" />
              <SkeletonBlock className="h-14 flex-1 rounded-xl" />
              <SkeletonBlock className="size-11 shrink-0 rounded-full" />
            </div>
            <SkeletonLine className="mx-auto mt-1 h-6 w-24" />
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <SkeletonBlock key={index} className="h-16 rounded-xl" />
              ))}
            </div>
            <SkeletonBlock className="mt-4 h-12 w-full rounded-xl" />
          </div>
        </aside>
        <div className="min-w-0 lg:col-start-1">
          <SkeletonLine className="w-40" />
          <SkeletonLine className="mt-2 w-full max-w-lg" />
          <SkeletonLine className="mt-1 w-full max-w-md" />
        </div>
      </div>
    </div>
  );
}
