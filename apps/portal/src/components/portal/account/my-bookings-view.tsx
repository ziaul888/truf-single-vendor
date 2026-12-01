"use client";

import { RefundStatus } from "../confirmation/refund-status";
import { balanceDeadlineLabel } from "../confirmation/balance-payment";
import { useState } from "react";
import { PortalLink as Link, useTurfPortal } from "@/components/portal/turf-portal-scope";
import { useInfiniteQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronRight, Mail } from "lucide-react";
import { BookingRowsSkeleton, MyBookingsSkeleton, accountPageClass } from "@/components/portal/loading/account-skeletons";
import { cn } from "@/lib/utils";
import { fromMinorUnits } from "@/lib/ground-format";
import { bookingSlotCount, formatBookingSlots } from "@/lib/booking-slots";
import { formatSlotDate, slotCountLabel } from "@/lib/slot-format";
import { listMyBookings, toAppPath } from "@/lib/portal-bookings";
import type { CustomerBooking } from "@/types/booking";
import { isUnderReview } from "@/components/portal/confirmation/confirmation-state";
import { customerBookingsKey, useCustomerSession, useCustomerSignOut } from "./use-customer-session";
import { CustomerSignInLink } from "./customer-sign-in-dialog";
import { BrowserPushAlerts } from "@/components/browser-push-alerts";
import { turfPortalApiPrefix } from "@/lib/turf-portal-path";

type Scope = "upcoming" | "past";
const PAGE_SIZE = 10;

const STATUS: Record<CustomerBooking["status"], { label: string; cls: string }> = {
  pending:   { label: "Pending",   cls: "bg-warning/15 text-warning" },
  confirmed: { label: "Confirmed", cls: "bg-success/15 text-success" },
  completed: { label: "Completed", cls: "bg-muted text-muted-foreground" },
  no_show:   { label: "No-show",   cls: "bg-destructive/15 text-destructive" },
  cancelled: { label: "Cancelled", cls: "bg-destructive/15 text-destructive" },
};

// Client-side only: filters the bookings already loaded for the current scope.
type StatusFilter = "all" | CustomerBooking["status"];
const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "no_show", label: "No-show" },
  { value: "cancelled", label: "Cancelled" },
];

/** Signed in: every booking made with this phone. Signed out: sign in, or use the email link. */
export function MyBookingsView() {
  const slug = useTurfPortal()?.slug;
  const session = useCustomerSession();
  const signOut = useCustomerSignOut();
  const [scope, setScope] = useState<Scope>("upcoming");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  if (session.isPending) {
    return <MyBookingsSkeleton />;
  }
  if (!session.data && session.isError) {
    return <AccountLoadError title="Couldn’t load your bookings" onRetry={() => session.refetch()} />;
  }
  if (!session.data) return <SignedOut />;

  const who = session.data.name ?? session.data.phone ?? session.data.verifiedEmail;
  return (
    <div className={cn(accountPageClass, "pt-3 sm:pt-8")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">My bookings</h1>
          <p className="mt-1 wrap-anywhere text-sm text-muted-foreground">Signed in as {who}{session.data.name && session.data.phone ? ` · ${session.data.phone}` : ""}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/account" className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground hover:text-foreground">Profile</Link>
          <button type="button" onClick={() => signOut.mutate()} disabled={signOut.isPending}
            className="min-h-11 text-sm font-medium text-muted-foreground hover:text-foreground">
            {signOut.isPending ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>

      {session.data.customerId && session.data.phone && (
        <div className="mt-6">
          <BrowserPushAlerts path={`/api/v1${turfPortalApiPrefix(slug)}/customer/push`} customerId={session.data.customerId}
            description="Get booking updates and payment reminders on this device." />
        </div>
      )}

      <div role="tablist" className="mt-6 inline-flex rounded-lg border p-1">
        {(["upcoming", "past"] as const).map((s) => (
          <button key={s} role="tab" type="button" aria-selected={scope === s} onClick={() => { setScope(s); setStatusFilter("all"); }}
            className={cn("min-h-11 rounded-md px-4 py-1.5 text-sm font-semibold capitalize", scope === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {s}
          </button>
        ))}
      </div>

      {/* Status filter: one scrollable row of chips over the bookings already loaded for this scope. */}
      <div className="mt-4 flex gap-2 overflow-x-auto" role="group" aria-label="Filter by status">
        {STATUS_FILTERS.map(({ value, label }) => (
          <button key={value} type="button" aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}
            className={cn("inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-sm font-semibold",
              statusFilter === value ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground")}>
            {label}
          </button>
        ))}
      </div>

      <BookingList key={scope} scope={scope} statusFilter={statusFilter} />
    </div>
  );
}

function BookingList({ scope, statusFilter }: { scope: Scope; statusFilter: StatusFilter }) {
  const slug = useTurfPortal()?.slug;
  const q = useInfiniteQuery({
    queryKey: [...customerBookingsKey(slug), scope],
    queryFn: ({ pageParam }) => listMyBookings(scope, pageParam, PAGE_SIZE, slug),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.limit < last.total ? last.page + 1 : undefined),
  });
  const rows = q.data?.pages.flatMap((p) => p.data) ?? [];
  const filteredRows = statusFilter === "all" ? rows : rows.filter((b) => b.status === statusFilter);

  if (q.isPending) return <BookingRowsSkeleton />;
  if (!q.data && q.isError) {
    return (
      <div className="mt-6 rounded-2xl border bg-card p-4">
        <p role="alert" className="text-sm text-destructive">{q.error.message}</p>
        <button type="button" disabled={q.isFetching} onClick={() => q.refetch()} className="min-h-11 text-sm font-semibold underline">
          Try again
        </button>
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <CalendarDays className="h-5 w-5 opacity-70" />
        </div>
        <p className="mt-3">{scope === "upcoming" ? "No upcoming bookings." : "No past bookings yet."}</p>
        <Link href="/grounds" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:opacity-90">Book a slot</Link>
      </div>
    );
  }
  if (filteredRows.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <CalendarDays className="h-5 w-5 opacity-70" />
        </div>
        <p className="mt-3">No {STATUS[statusFilter as CustomerBooking["status"]].label.toLowerCase()} bookings in this list.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      {filteredRows.map((b) => <BookingRow key={b.id} booking={b} />)}
      {q.hasNextPage && (
        <button type="button" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}
          className="w-full rounded-lg border py-2.5 text-sm font-medium hover:bg-muted">
          {q.isFetchingNextPage ? "Loading…" : "Show more"}
        </button>
      )}
    </div>
  );
}

function BookingRow({ booking: b }: { booking: CustomerBooking }) {
  const status = STATUS[b.status];
  const day = new Date(`${b.slot.date}T00:00:00`);
  return (
    <Link href={toAppPath(b.confirmationUrl)}
      className="flex items-center gap-3 rounded-2xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-sm sm:gap-4">
      {/* Compact date block, visible on every width. */}
      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-muted">
        <span className="text-base font-extrabold leading-none">{day.getDate()}</span>
        <span className="mt-0.5 text-[11px] font-semibold uppercase leading-none text-muted-foreground">
          {day.toLocaleDateString("en-US", { month: "short" })}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-bold">{b.ground.name}</p>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", status.cls)}>{status.label}</span>
          {(b.canPay || b.balance?.wallets.length) ? <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold">Payment due</span> : null}
          {b.cancelRequested && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold">Cancellation requested</span>}
          {isUnderReview(b) && !b.cancelRequested && (
            <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold">Verifying payment</span>
          )}
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {formatSlotDate(b.slot.date)} · {formatBookingSlots(b)}{bookingSlotCount(b) > 1 && ` (${slotCountLabel(bookingSlotCount(b))})`} · #{b.bookingNumber}
        </p>
        {b.balance?.expired ? <p className="text-xs text-muted-foreground">Balance deadline passed</p>
          : b.balance && b.due > 0 && b.status === "confirmed" ? (
            <p className="text-xs text-muted-foreground">Balance due before {balanceDeadlineLabel(b.balance)}</p>
          ) : null}
        <RefundStatus booking={b} />
      </div>
      <div className="text-right">
        <p className="font-bold">৳{fromMinorUnits(b.total).toLocaleString()}</p>
        {b.due > 0 && b.status !== "cancelled" && !isUnderReview(b) && (
          <p className="text-xs text-muted-foreground">৳{fromMinorUnits(b.due).toLocaleString()} due</p>
        )}
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
    </Link>
  );
}

/** Signed out: offer sign-in for bookings or account details. */
export function SignedOut({ title = "Your bookings", from = "/my-bookings" }: { title?: string; from?: string }) {
  return (
    <div className="portal-safe-x mx-auto max-w-xl py-8 text-center sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent">
        <Mail className="h-8 w-8 text-accent-foreground" />
      </div>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">
        Sign in with your phone or email to see your bookings, or open the link in your confirmation email.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <CustomerSignInLink href={`/sign-in?from=${encodeURIComponent(from)}`}
          className="inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:opacity-90">
          Sign in with phone
        </CustomerSignInLink>
        <Link href="/grounds" className="inline-flex h-11 items-center rounded-lg border px-5 text-sm font-semibold hover:bg-muted">
          Browse grounds
        </Link>
      </div>
    </div>
  );
}

export function AccountLoadError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div className={accountPageClass}>
      <h1 className="text-2xl font-bold">{title}</h1>
      <button type="button" onClick={onRetry} className="mt-2 min-h-11 text-sm font-semibold underline">Try again</button>
    </div>
  );
}
