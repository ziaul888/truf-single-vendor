"use client";

import { useTurfPortal } from "@/components/portal/turf-portal-scope";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { PAYMENT_METHOD_NAME } from "./refund-status";
import { takaLabel } from "../checkout/checkout-totals";
import { cancelPublicBooking, PortalApiError } from "@/lib/portal-bookings";
import { bookingSlotCount } from "@/lib/booking-slots";
import type { PublicBooking } from "@/types/booking";

/** "Cancel booking" with an in-page confirmation step. Cancelling refunds in full and frees the slot (every slot, for a booking with several). */
export function CancelBooking({
  booking, token, onCancelled, onStale,
}: {
  booking: PublicBooking; token: string; onCancelled: (b: PublicBooking) => void; onStale: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const slug = useTurfPortal()?.slug;
  const cancel = useMutation({
    mutationFn: () => cancelPublicBooking(booking.id, token, slug),
    onSuccess: (updated) => {
      setConfirming(false);
      onCancelled(updated);
    },
    onError: (error) => {
      if (error instanceof PortalApiError && ["CANCELLATION_WINDOW_PASSED", "BALANCE_DEADLINE_PASSED", "BOOKING_CHANGED", "BOOKING_ALREADY_CANCELLED", "PAYMENT_UNDER_REVIEW"].includes(error.code ?? "")) onStale();
    },
  });

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="mt-3 min-h-11 w-full rounded-lg border border-destructive/30 px-3 py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/5"
      >
        Cancel booking
      </button>
    );
  }

  const collected = booking.cancellation?.collected;
  const refundNote = collected?.length
    ? ` Expected refund: ${collected.map(({ method, amount }) => `${takaLabel(amount)} via ${PAYMENT_METHOD_NAME[method]}`).join(", ")}.`
    : booking.paid > 0 ? ` Expected refund: ${takaLabel(booking.paid)}.` : " There is no payment to refund.";
  return (
    <div role="alertdialog" aria-label="Cancel booking" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <p className="font-semibold">Cancel this booking?</p>
      <p className="mt-1 text-muted-foreground">{bookingSlotCount(booking) > 1 ? `All ${bookingSlotCount(booking)} slots will be released.` : "The slot will be released."}{refundNote}</p>
      {cancel.isError && (
        <p role="alert" className="mt-2 text-destructive">{cancel.error.message}</p>
      )}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => cancel.mutate()}
          disabled={cancel.isPending}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-destructive px-3 text-sm font-semibold text-destructive-foreground hover:opacity-90 disabled:opacity-60"
        >
          {cancel.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Yes, cancel
        </button>
        <button
          type="button"
          onClick={() => { setConfirming(false); cancel.reset(); }}
          disabled={cancel.isPending}
          className="h-11 flex-1 rounded-lg border px-3 text-sm font-semibold hover:bg-muted disabled:opacity-60"
        >
          Keep booking
        </button>
      </div>
    </div>
  );
}
