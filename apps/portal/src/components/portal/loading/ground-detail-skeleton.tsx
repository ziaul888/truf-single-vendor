import { SkeletonBlock } from "./skeleton-block";
import { SkeletonLine } from "./skeleton-line";
import { SlotPickerSkeleton } from "./slot-picker-skeleton";
import { GroundDetailFrame } from "../ground-detail-frame";

/**
 * The photo region is optional. Only the resolved page knows if it needs one.
 */
export function GroundDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading ground">
      <GroundDetailFrame
        className="page-loading"
        breadcrumb={<SkeletonLine className="mb-3 h-11 w-28 md:h-4" />}
        heading={<HeaderSkeleton />}
        picker={<SlotPickerSkeleton />}
        details={(
          <>
            <section className="mt-5 border-b pb-5 sm:mt-8 sm:pb-8">
              <SkeletonLine className="mb-2 h-6 w-36" />
              <SkeletonLine className="h-5.75 w-1/2" />
            </section>
            <SpecsSkeleton />
            <LocationSkeleton />
          </>
        )}
      />
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center gap-2">
          <SkeletonBlock className="h-7 w-16 rounded-md" />
          <SkeletonLine className="h-4 w-28" />
        </div>
        <SkeletonLine className="h-9 w-64 max-w-full sm:h-10" />
        <SkeletonLine className="mt-1 w-72 max-w-full" />
        <SkeletonLine className="mt-3 w-36" />
        <SkeletonLine className="mt-1 w-56 max-w-full" />
      </div>
      <SkeletonBlock className="size-11 shrink-0 rounded-full md:size-10" />
    </div>
  );
}

function SpecsSkeleton() {
  return (
    <section className="mt-4 border-b pb-5 sm:mt-6 sm:pb-8">
      <SkeletonLine className="mb-3 h-6 w-32" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-lg bg-muted/40 p-3">
            <SkeletonLine className="h-[16.5px] w-16" />
            <SkeletonLine className="mt-0.5 w-20" />
          </div>
        ))}
      </div>
    </section>
  );
}

function LocationSkeleton() {
  return (
    <section className="mt-4 border-b pb-5 sm:mt-6 sm:pb-8">
      <SkeletonLine className="mb-3 h-6 w-24" />
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <SkeletonBlock className="mt-0.5 h-5 w-5 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1">
            <SkeletonLine className="w-56 max-w-full" />
          </div>
        </div>
        <SkeletonBlock className="h-10 shrink-0 rounded-lg sm:w-40" />
      </div>
    </section>
  );
}
