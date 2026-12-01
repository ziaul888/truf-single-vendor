import { SkeletonBlock } from "./skeleton-block";
import { SkeletonLine } from "./skeleton-line";
import { PortalBottomAction } from "../portal-bottom-action";

export const checkoutPageClass = "portal-safe-x mx-auto grid max-w-5xl grid-cols-1 gap-6 py-4 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 lg:px-8 lg:py-12";
export const checkoutFormClass = "mt-4 space-y-4 rounded-2xl border bg-card p-4 sm:mt-6 sm:p-6 lg:mt-8 lg:space-y-5";

export function CheckoutActionSkeleton() {
  return <SkeletonBlock className="h-12 w-full rounded-lg" />;
}

export function PaymentOptionsSkeleton() {
  return (
    <div className="space-y-2" aria-hidden>
      {[0, 1].map((option) => (
        <div key={option} className="flex gap-3 rounded-lg border bg-muted/40 p-4">
          <SkeletonBlock className="mt-0.5 size-4 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <SkeletonLine className="w-28 max-w-full" />
            <SkeletonLine className="h-4 w-full" />
            <SkeletonLine className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Checkout while it loads: title, stepper and the details / payment form beside the booking summary
 * (on phones a compact summary above the form instead).
 */
export function CheckoutSkeleton() {
  return (
    <div role="status" aria-label="Loading checkout" className={checkoutPageClass}>
      <section className="page-loading min-w-0">
        <SkeletonLine className="h-9 w-52" />
        <SkeletonLine className="mt-1 w-48" />
        <div className="mt-6 mb-2 flex items-center gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="contents">
              {i > 0 && <span className="h-px flex-1 bg-border" />}
              <div className="flex items-center gap-2">
                <SkeletonBlock className="h-7 w-7 rounded-full" />
                <SkeletonLine className="w-12" />
              </div>
            </div>
          ))}
        </div>
        <CompactSummarySkeleton />
        <FormSkeleton />
      </section>
      <aside className="page-loading hidden lg:sticky lg:top-20 lg:block lg:self-start">
        <SummarySkeleton />
      </aside>
      <PortalBottomAction mobileOnly>
        <CheckoutActionSkeleton />
      </PortalBottomAction>
    </div>
  );
}

/** A labelled input as in CheckoutForm's Field. */
function FieldSkeleton({ className, hint }: { className?: string; hint?: boolean }) {
  return (
    <div className={className}>
      <SkeletonLine className="h-4 w-20" />
      {/* Inputs are text-base on phones (no iOS zoom), text-sm from sm */}
      <SkeletonBlock className="mt-1 h-11 rounded-lg md:h-9.5" />
      {hint && <SkeletonLine className="mt-1 h-4 w-56 max-w-full" />}
    </div>
  );
}

/** Form card with payment options and room for the terms and action. */
function FormSkeleton() {
  return (
    <div className={checkoutFormClass}>
      <div>
        <SkeletonLine className="mb-4 h-6 w-28" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton className="sm:col-span-2" hint />
        </div>
      </div>
      <div className="border-t pt-6">
        <SkeletonLine className="mb-4 h-6 w-24" />
        <PaymentOptionsSkeleton />
      </div>
      {/* The terms line wraps to two lines on phones */}
      <div className="min-h-11">
        <SkeletonLine className="w-80 max-w-full" />
        <SkeletonLine className="w-32 sm:hidden" />
      </div>
      <SkeletonBlock className="hidden h-12 rounded-lg lg:block" />
    </div>
  );
}

/** Below lg: badge and ground name, the date · time line, then the price lines. */
function CompactSummarySkeleton() {
  return (
    <div className="mt-6 rounded-2xl border bg-card p-4 lg:hidden">
      <div className="flex items-center gap-2">
        <SkeletonBlock className="h-5 w-14 rounded-md" />
        <SkeletonLine className="h-6 w-32" />
      </div>
      <SkeletonLine className="mt-1 w-48 max-w-full" />
      <div className="mt-4 space-y-1.5 border-t pt-4">
        <SummaryRowSkeleton />
        <SummaryRowSkeleton />
        <div className="flex justify-between border-t pt-2">
          <SkeletonLine className="h-6 w-12" />
          <SkeletonLine className="h-6 w-16" />
        </div>
      </div>
    </div>
  );
}

/** "Your booking": ground photo and name, date / time / sport, then the price lines. */
function SummarySkeleton() {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <SkeletonLine className="mb-3 h-6 w-28" />
      <div className="flex gap-3">
        <SkeletonBlock className="h-20 w-20 shrink-0 rounded-lg" />
        <div className="flex-1">
          <SkeletonBlock className="h-5 w-14 rounded-md" />
          <SkeletonLine className="mt-1 h-6 w-32" />
          <SkeletonLine className="h-4 w-40 max-w-full" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {Array.from({ length: 3 }).map((_, i) => <SummaryRowSkeleton key={i} />)}
      </div>
      <div className="mt-4 space-y-1.5 border-t pt-4">
        <SummaryRowSkeleton />
        <SummaryRowSkeleton />
        <div className="flex justify-between border-t pt-2">
          <SkeletonLine className="h-6 w-12" />
          <SkeletonLine className="h-6 w-16" />
        </div>
      </div>
    </div>
  );
}

function SummaryRowSkeleton() {
  return (
    <div className="flex justify-between">
      <SkeletonLine className="w-16" />
      <SkeletonLine className="w-24" />
    </div>
  );
}
