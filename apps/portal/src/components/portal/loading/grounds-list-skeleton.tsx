import { SkeletonBlock } from "./skeleton-block";
import { SkeletonLine } from "./skeleton-line";

/**
 * The grounds list while it loads: filters (an icon button below md, the full panel from md,
 * a 260px column from lg), the date bar, the results header and the ground cards.
 */
export function GroundsListSkeleton() {
  return (
    <div
      className="page-loading portal-safe-x mx-auto grid max-w-7xl grid-cols-1 gap-4 py-4 sm:gap-8 sm:px-6 sm:py-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8"
      role="status"
      aria-label="Loading grounds"
    >
      <FiltersSkeleton />
      <div className="min-w-0">
        <SkeletonLine className="mb-3 h-8 w-28 md:hidden" />
        <DateBarSkeleton />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <SkeletonLine className="w-56 max-w-[60%]" />
          <SkeletonBlock className="h-11 w-44 rounded-lg md:h-9.5" />
        </div>
        <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-5">
          {Array.from({ length: 3 }, (_, i) => <GroundRowSkeleton key={i} />)}
        </div>
      </div>
    </div>
  );
}

function FiltersSkeleton() {
  return (
    <div className="hidden h-fit rounded-2xl border bg-card p-5 md:block lg:sticky lg:top-20">
      <SkeletonLine className="w-16" />
      <FilterGroupSkeleton rows={7} />
      <div className="mt-5">
        <SkeletonLine className="mb-2 h-4 w-14" />
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 9 }).map((_, i) => <SkeletonBlock key={i} className="h-6.5 rounded-full" />)}
        </div>
      </div>
      <FilterGroupSkeleton rows={3} />
    </div>
  );
}

function FilterGroupSkeleton({ rows }: { rows: number }) {
  return (
    <div className="mt-5">
      <SkeletonLine className="mb-2 h-4 w-14" />
      <div className="space-y-1.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex h-5 items-center gap-2">
            <SkeletonBlock className="h-4 w-4 rounded" />
            <SkeletonLine className="w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** "See free slots for a day": icon, label, date input and button in a bordered bar. */
function DateBarSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border bg-card p-3 sm:flex sm:flex-wrap">
      <div className="flex items-center gap-2">
        <SkeletonLine className="w-32 max-w-full" />
      </div>
      {/* The filter icon: phones only */}
      <SkeletonBlock className="size-11 rounded-md sm:order-last sm:ml-auto md:hidden" />
      <div className="col-span-2 flex items-center gap-2 sm:contents">
        <SkeletonBlock className="h-11 min-w-0 flex-1 rounded-md sm:w-36 sm:flex-none" />
        <SkeletonBlock className="h-11 w-24 rounded-md md:h-8" />
      </div>
    </div>
  );
}

/** Mirrors a list card: 128px image on the left; name, details, price and "View ground" on the right. */
function GroundRowSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex">
        <SkeletonBlock className="w-20 shrink-0 rounded-none sm:w-32" />
        <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
          <SkeletonLine className="h-6 w-36 max-w-full" />
          <SkeletonLine className="mt-0.5 h-4 w-28 max-w-full" />
          <SkeletonLine className="mt-1 h-4 w-32 max-w-full" />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
            <SkeletonLine className="h-6 w-16" />
            <SkeletonBlock className="h-11 w-24 rounded-md md:h-8" />
          </div>
        </div>
      </div>
      <div className="border-t p-3 sm:p-4">
        <SkeletonLine className="mb-2 h-4 w-32" />
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2].map((slot) => <SkeletonBlock key={slot} className="h-11 w-14 rounded-lg" />)}
        </div>
      </div>
    </div>
  );
}
