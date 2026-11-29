import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { PortalLink } from "../turf-portal-scope";
import { SkeletonBlock } from "../loading/skeleton-block";

export const confirmationCardClass = "w-full min-w-0 overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm";
export const confirmationCardHeaderClass = "flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-6";
export const confirmationCardStatsClass = "grid grid-cols-2 gap-x-3 gap-y-4 border-y bg-muted/35 px-4 py-4 text-sm sm:grid-cols-3 sm:px-6";
export const confirmationCardTotalsClass = "space-y-2 px-4 py-4 text-sm sm:px-6";

export function ConfirmationFrame({ children, loading = false }: { children: ReactNode; loading?: boolean }) {
  return (
    <section
      className="bg-background py-5 text-foreground sm:py-12"
      role={loading ? "status" : undefined}
      aria-label={loading ? "Loading your booking" : undefined}
    >
      <div className="portal-safe-x mx-auto flex max-w-2xl flex-col items-center gap-5 sm:gap-7 sm:px-6 lg:px-8">
        {children}
        {loading ? (
          <SkeletonBlock className="h-11 w-40 rounded-lg" />
        ) : (
          <PortalLink href="/grounds" data-football-kick className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border bg-card px-4 text-sm font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            Book another slot <ArrowRight className="size-4" aria-hidden />
          </PortalLink>
        )}
      </div>
    </section>
  );
}
