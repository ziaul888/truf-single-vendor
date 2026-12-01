"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { useTurfPortal } from "@/components/portal/turf-portal-scope";
import { PortalLink as Link } from "@/components/portal/turf-portal-scope";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmationSkeleton } from "@/components/portal/loading/confirmation-skeleton";
import { clearPaymentReturn, getPublicBooking, paidBeforeLeaving, PortalApiError } from "@/lib/portal-bookings";
import type { PublicBooking } from "@/types/booking";
import { confirmationState, MAX_POLLS, paymentLanded, POLL_INTERVAL_MS } from "./confirmation-state";
import { ConfirmationHero, ConfirmationMessage } from "./confirmation-hero";
import { BookingDetailsCard } from "./booking-details-card";
import { CancelBooking } from "./cancel-booking";
import { RequestCancel } from "./request-cancel";
import { PayNow } from "./pay-now";
import { BalancePayment } from "./balance-payment";
import { RefundStatus } from "./refund-status";
import { customerBookingsKey } from "../account/use-customer-session";
import { formatSlotDate } from "@/lib/slot-format";
import { ConfirmationFrame } from "./confirmation-frame";
import { PortalBottomAction } from "@/components/portal/portal-bottom-action";

const NOT_FOUND_BODY = "Use the link in your email, or open it from My bookings.";

/** Loads the booking by its signed link and shows the view for its current state. */
export function ConfirmationView({ id, token, venueName, venuePhone, venueEmail }: {
  id: string; token?: string; venueName: string; venuePhone: string; venueEmail: string;
}) {
  const slug = useTurfPortal()?.slug;
  const queryClient = useQueryClient();
  const queryKey = ["portal", "booking", slug ?? null, id, token];
  // Set when the customer just came back from Stripe (checkout or "Pay now"); read once.
  const [paidBefore] = useState(() => (typeof window === "undefined" ? null : paidBeforeLeaving(id)));
  // dataUpdatedAt is read so each poll re-renders; the poll count lives on the query state.
  const { data: booking, error, isPending, dataUpdatedAt, refetch } = useQuery({
    queryKey,
    queryFn: () => getPublicBooking(id, token ?? "", slug),
    enabled: !!token,
    // Right after Stripe redirects back the webhook may not have landed yet: poll ~20s.
    refetchInterval: (q) =>
      q.state.data && !paymentLanded(q.state.data, paidBefore) && q.state.dataUpdateCount <= MAX_POLLS
        ? POLL_INTERVAL_MS
        : q.state.data?.balance && q.state.data.balance.amount > 0 &&
          (q.state.data.status === "pending" || q.state.data.status === "confirmed")
          ? 15_000 : false,
    // A wrong or missing token is a 404 with a code; retrying won't help.
    retry: (count, err) => !(err instanceof PortalApiError && err.code) && count < 2,
  });

  const polls = dataUpdatedAt ? (queryClient.getQueryState(queryKey)?.dataUpdateCount ?? 0) : 0;
  const waitingForPayment = !!booking && !paymentLanded(booking, paidBefore) && polls <= MAX_POLLS;
  // Once the payment shows up (or we give up), forget the Stripe return so a reload doesn't poll again.
  useEffect(() => {
    if (booking && paidBefore !== null && !waitingForPayment) clearPaymentReturn(id);
  }, [booking, paidBefore, waitingForPayment, id]);

  const cancelAt = booking?.cancellation?.deadline?.at;
  const balanceAt = (booking?.balance?.amount ?? 0) > 0 && booking?.status === "confirmed" ? booking?.balance?.deadline : undefined;
  useEffect(() => {
    const deadlines = [cancelAt, balanceAt].flatMap((value) => value ? [Date.parse(value)] : [])
      .filter((time) => time > Date.now());
    if (!deadlines.length) return;
    const timer = setTimeout(() => { void refetch(); }, Math.min(Math.min(...deadlines) - Date.now() + 1000, 2_147_483_647));
    return () => clearTimeout(timer);
  }, [cancelAt, balanceAt, dataUpdatedAt, refetch]);

  if (!token || (error instanceof PortalApiError && error.code === "BOOKING_NOT_FOUND")) {
    return <ConfirmationFrame><ConfirmationMessage title="We couldn't find this booking." body={NOT_FOUND_BODY} /></ConfirmationFrame>;
  }
  if (isPending) {
    return <ConfirmationSkeleton />;
  }
  if (!booking) {
    const body = (
      <>
        {error?.message}{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold text-foreground underline underline-offset-4">Try again</button>
      </>
    );
    return <ConfirmationFrame><ConfirmationMessage title="Couldn't load your booking" body={body} /></ConfirmationFrame>;
  }

  const state = confirmationState(booking, waitingForPayment);
  // Stripe polling gave up after ~20s and the payment still hasn't shown up: say so
  // instead of going silent (the hero switches from "Confirming" to "Waiting for payment").
  const paymentStalled = paidBefore !== null && !!booking && !paymentLanded(booking, paidBefore) && polls > MAX_POLLS;
  const onUpdated = (updated: PublicBooking) => {
    queryClient.setQueryData(queryKey, updated);
    void queryClient.invalidateQueries({ queryKey: customerBookingsKey(slug) });
  };
  const refresh = () => { void refetch(); };
  const deadline = booking.cancellation?.deadline;
  const contact = venuePhone ? `tel:${venuePhone.replace(/[^+\d]/g, "")}` : venueEmail ? `mailto:${venueEmail}` : null;
  const showPayNow = booking.canPay && state !== "confirming";
  const cancelControl =
    booking.cancelRequested && state === "verifying" ? (
      <RequestCancel booking={booking} token={token} onRequested={onUpdated} onStale={refresh} />
    ) : booking.canCancel && state !== "confirming" ? (
      <CancelBooking booking={booking} token={token} onCancelled={onUpdated} onStale={refresh} />
    ) : booking.canRequestCancel ? (
      <RequestCancel booking={booking} token={token} onRequested={onUpdated} onStale={refresh} />
    ) : deadline && state !== "confirming" ? (
      <div className="mt-3 rounded-lg border p-3 text-sm">
        <p>Contact the venue to cancel this booking.</p>
        {contact && <a href={contact} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Contact venue</a>}
      </div>
    ) : null;

  return (
    <ConfirmationFrame>
      <ConfirmationHero state={state} booking={booking} />
      {paymentStalled && (
        <p role="status" className="mx-auto mt-4 max-w-lg rounded-lg border bg-muted/40 p-4 text-center text-sm">
          Still processing — your payment hasn&apos;t shown up yet. Check again in a moment.{" "}
          <button type="button" onClick={() => refetch()} className="font-semibold underline underline-offset-4">Check again</button>
        </p>
      )}
      <BookingDetailsCard booking={booking} state={state} venueName={venueName}>
        <BalancePayment booking={booking} token={token} onUpdated={onUpdated} onStale={refresh} />
        <RefundStatus booking={booking} />
        {deadline && !booking.cancelRequested && (
          <p className="mt-3 text-sm text-muted-foreground">
            Online cancellation deadline {formatSlotDate(deadline.date)} · {deadline.time} venue time.
          </p>
        )}
      </BookingDetailsCard>
      {/* After a booking, offer booking-update notifications once. The signed link
          carries no customer session, so enrolment itself lives in My bookings —
          this card just points there, and stays dismissed for this booking. */}
      {["reserved", "verifying", "confirmed", "unpaid"].includes(state) && (
        <PostBookingPushNudge bookingId={booking.id} />
      )}
      {/* Primary actions pinned to a sticky bottom bar instead of mid-page buttons only.
          The balance form stays in the card above — it is a form, not a single action. */}
      {(showPayNow || cancelControl) && (
        <PortalBottomAction>
          <div className="flex w-full flex-col gap-2">
            {showPayNow && <PayNow booking={booking} token={token} onNothingDue={() => refetch()} />}
            {cancelControl}
          </div>
        </PortalBottomAction>
      )}
    </ConfirmationFrame>
  );
}

function PostBookingPushNudge({ bookingId }: { bookingId: string }) {
  const storageKey = `turfops:push-nudge:${bookingId}`;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  });
  if (dismissed) return null;
  function dismiss() {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // Keep it dismissed for this visit even when browser storage is unavailable.
    }
    setDismissed(true);
  }
  return (
    <section aria-label="Booking updates" className="mx-auto mt-4 flex w-full max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Bell aria-hidden className="size-4 shrink-0" /> Get booking updates
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Turn on browser notifications to hear when your booking is confirmed and when a payment is due.
        </p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={dismiss} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-muted-foreground hover:text-foreground">
          Not now
        </button>
        <Link href="/my-bookings" onClick={dismiss} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
          Enable notifications
        </Link>
      </div>
    </section>
  );
}
