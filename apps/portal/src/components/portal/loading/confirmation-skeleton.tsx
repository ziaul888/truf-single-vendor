import { SkeletonBlock } from "./skeleton-block";
import { SkeletonLine } from "./skeleton-line";
import { ConfirmationFrame, confirmationCardClass, confirmationCardHeaderClass, confirmationCardStatsClass, confirmationCardTotalsClass } from "../confirmation/confirmation-frame";

/** The same receipt layout is shown during both the route and booking query waits. */
export function ConfirmationSkeleton() {
  return (
    <ConfirmationFrame loading>
      <div className="flex w-full max-w-lg flex-col items-center" aria-hidden>
        <SkeletonBlock className="size-12 rounded-2xl sm:size-14" />
        <SkeletonLine className="mt-4 h-8 w-56 max-w-full sm:h-9" />
        <SkeletonLine className="mt-2 w-full max-w-md" />
        <SkeletonLine className="w-56 max-w-full" />
      </div>
      <div className={confirmationCardClass} aria-hidden>
        <div className={confirmationCardHeaderClass}>
          <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
            <SkeletonBlock className="size-12 shrink-0 rounded-xl sm:size-14" />
            <div className="min-w-0 flex-1">
              <SkeletonLine className="h-6 w-32 max-w-full" />
              <SkeletonLine className="w-28 max-w-full" />
            </div>
          </div>
          <SkeletonBlock className="h-6 w-20 rounded-full" />
        </div>
        <div className={confirmationCardStatsClass}>
          {[0, 1, 2].map((index) => (
            <div key={index} className="max-sm:last:col-span-2">
              <SkeletonLine className="h-4 w-20" />
              <SkeletonLine className="mt-1 w-24" />
            </div>
          ))}
        </div>
        <div className={confirmationCardTotalsClass}>
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex justify-between gap-3">
              <SkeletonLine className="w-20" />
              <SkeletonLine className="w-24" />
            </div>
          ))}
        </div>
      </div>
    </ConfirmationFrame>
  );
}
