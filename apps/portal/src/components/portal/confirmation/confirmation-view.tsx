"use client";

import { useEffect, useState } from "react";
import { useTurfPortal } from "@/components/portal/turf-portal-scope";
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
const STATUS_REFRESH_MS = 15_000;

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
    refetchOnWindowFocus: "always",
    refetchInterval: ({ state }) => {
      const current = state.data;
      if (!current || (state.error instanceof PortalApiError && state.error.code === "BOOKING_NOT_FOUND")) {
        return false;
      }
      // Stripe's webhook usually arrives shortly after the customer returns.
      if (!paymentLanded(current, paidBefore) && state.dataUpdateCount <= MAX_POLLS) {
        return POLL_INTERVAL_MS;
      }
      const refundPending = current.cancellation?.refunds.some((refund) => refund.status === "pending");
      return current.status === "pending" || current.status === "confirmed" || refundPending
        ? STATUS_REFRESH_MS
        : false;
    },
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
  const onUpdated = async (updated: PublicBooking) => {
    await queryClient.cancelQueries({ queryKey, exact: true });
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
        <p role="status" className="mx-auto max-w-lg rounded-lg border bg-muted/40 p-4 text-center text-sm">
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
        {cancelControl}
      </BookingDetailsCard>
      {showPayNow && (
        <PortalBottomAction>
          <div className="w-full">
            <PayNow booking={booking} token={token} onNothingDue={() => refetch()} />
          </div>
        </PortalBottomAction>
      )}
    </ConfirmationFrame>
  );
}
