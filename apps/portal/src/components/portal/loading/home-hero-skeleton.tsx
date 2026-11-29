import { SkeletonBlock } from "./skeleton-block";
import { SkeletonLine } from "./skeleton-line";

/** Availability search and its supporting media use the same order as the home screen. */
export function HomeHeroSkeleton() {
  return (
    <section className="relative flex flex-col md:h-112 md:justify-end md:overflow-hidden">
      <SkeletonBlock className="order-last h-28 rounded-none md:absolute md:inset-0 md:h-auto" />
      <div className="portal-safe-x relative w-full py-4 md:px-6 md:pb-10 lg:px-8">
        <BookingCardSkeleton />
      </div>
    </section>
  );
}

/** Date and action are present in both the single-ground and multi-ground search. */
function BookingCardSkeleton() {
  return (
    <div className="mx-auto max-w-3xl rounded-2xl border bg-card p-4 md:rounded-3xl md:p-5">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <SkeletonLine className="h-7 w-40 max-w-full md:h-8" />
          <SkeletonLine className="h-4 w-32 max-w-full" />
        </div>
        <SkeletonLine className="h-7 w-20" />
      </div>
      <div className="grid gap-2 sm:gap-3 md:grid-cols-[1fr_8rem]">
        <SkeletonBlock className="h-14" />
        <SkeletonBlock className="h-12 md:h-14" />
      </div>
    </div>
  );
}
