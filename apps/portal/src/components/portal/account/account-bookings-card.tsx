"use client";

import { customerBookingsKey } from "./use-customer-session";
import { PortalLink as Link, useTurfPortal } from "@/components/portal/turf-portal-scope";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronRight } from "lucide-react";
import { listMyBookings, toAppPath } from "@/lib/portal-bookings";
import { bookingSlotCount, formatBookingSlots } from "@/lib/booking-slots";
import { formatSlotDate, slotCountLabel, slotPriceLabel } from "@/lib/slot-format";
import { SkeletonBlock } from "@/components/portal/loading/skeleton-block";
import { accountCardClass } from "@/components/portal/loading/account-skeletons";
import { isUnderReview } from "@/components/portal/confirmation/confirmation-state";

/** Next booking plus upcoming / past totals, linking to My bookings. */
export function AccountBookingsCard() {
  const slug = useTurfPortal()?.slug;
  const upcoming = useQuery({ queryKey: [...customerBookingsKey(slug), "summary", "upcoming"], queryFn: () => listMyBookings("upcoming", 1, 1, slug) });
  const past = useQuery({ queryKey: [...customerBookingsKey(slug), "summary", "past"], queryFn: () => listMyBookings("past", 1, 1, slug) });
  const next = upcoming.data?.data[0];

  return (
    <section className={accountCardClass}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-bold"><CalendarDays className="h-4 w-4 text-primary" />Bookings</h2>
        <Link href="/my-bookings" className="flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
          My bookings <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Count label="Upcoming" value={upcoming.data?.total} />
        <Count label="Past" value={past.data?.total} />
      </dl>

      {upcoming.isPending ? (
        <div role="status" aria-label="Loading upcoming bookings">
          <SkeletonBlock className="mt-4 h-16" />
        </div>
      ) : !upcoming.data && upcoming.isError ? (
        <button type="button" onClick={() => upcoming.refetch()} className="mt-4 min-h-11 text-sm font-semibold underline">
          Retry upcoming bookings
        </button>
      ) : next ? (
        <Link href={toAppPath(next.confirmationUrl)} className="mt-4 block rounded-xl border p-4 transition-colors hover:border-primary">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Next up</p>
          <p className="mt-1 font-semibold">{next.ground.name}</p>
          <p className="text-sm text-muted-foreground">
            {formatSlotDate(next.slot.date)} · {formatBookingSlots(next)}{bookingSlotCount(next) > 1 && ` (${slotCountLabel(bookingSlotCount(next))})`} · {next.bookingNumber}
          </p>
          {next.due > 0 && !isUnderReview(next) && <p className="mt-1 text-sm font-semibold text-accent">{slotPriceLabel(next.due)} to pay</p>}
        </Link>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">
          No upcoming bookings. <Link href="/grounds" className="font-semibold text-accent hover:underline">Find a slot</Link>
        </p>
      )}
    </section>
  );
}

function Count({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="rounded-xl bg-muted/40 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-extrabold tabular-nums">{value ?? "—"}</dd>
    </div>
  );
}
