import { SkeletonBlock } from "./skeleton-block";
import { SkeletonLine } from "./skeleton-line";

export function HomeSectionsSkeleton() {
  return (
    <div className="portal-safe-x mx-auto max-w-7xl pt-6 sm:px-6 sm:pt-10 lg:px-8">
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl border bg-card sm:grid-cols-4">
        {[0, 1, 2, 3].map((stat) => (
          <div key={stat} className="flex min-w-0 flex-col gap-2 px-3 py-3.5 even:border-l nth-[n+3]:border-t sm:gap-3 sm:border-l sm:nth-[n+3]:border-t-0 sm:first:border-l-0 sm:p-4 lg:flex-row lg:items-center lg:px-5">
            <SkeletonBlock className="size-8 shrink-0 rounded-lg lg:size-10" />
            <div className="min-w-0 flex-1">
              <SkeletonLine className="h-5 w-16 max-w-full lg:h-6" />
              <SkeletonLine className="mt-1 h-4 w-20 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
