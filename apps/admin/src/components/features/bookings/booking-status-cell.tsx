"use client";

import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useConfirmBooking } from "@/hooks/useBookings";
import { toApiFailure } from "@/lib/api-error";
import type { Booking } from "@/types/booking";
import { toast } from "sonner";
import {
  BOOKING_STATUS_LABEL, bookingStatusVariant, isAwaitingCardPayment, isAwaitingWalletVerification, isCancellable,
} from "./booking-status-helpers";

/**
 * Inline status: there is no generic status update, so "Confirmed" calls confirm
 * and "Cancelled" opens the cancel dialog (which asks about the refund).
 */
export function StatusCell({ booking, onCancel, triggerClassName = "h-7 w-32 text-xs" }: {
  booking: Booking;
  onCancel: (b: Booking) => void;
  /** The phone card list fits the trigger to its label. */
  triggerClassName?: string;
}) {
  const confirm = useConfirmBooking();
  const statusLabel = BOOKING_STATUS_LABEL[booking.status];

  if (!isCancellable(booking)) {
    return <Badge variant={bookingStatusVariant(booking.status)}>{statusLabel}</Badge>;
  }

  // bKash / Nagad payments are verified from Confirm Bookings or the detail page, where the TrxID shows.
  const canConfirm = booking.status === "pending" && !isAwaitingCardPayment(booking) && !isAwaitingWalletVerification(booking);

  function handleChange(value: string) {
    if (value === "cancelled") return onCancel(booking);
    if (value !== "confirmed" || booking.status === "confirmed") return;
    confirm.mutate(
      { id: booking.id, notifyCustomer: true },
      {
        onSuccess: () => toast.success(`Booking ${booking.bookingNumber} confirmed`),
        onError: (err) => toast.error(toApiFailure(err).error),
      },
    );
  }

  return (
    <Select value={booking.status} onValueChange={handleChange} disabled={confirm.isPending}>
      <SelectTrigger className={triggerClassName} aria-label={`Booking status: ${statusLabel}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {booking.status === "pending" && <SelectItem value="pending">Pending</SelectItem>}
        {(canConfirm || booking.status === "confirmed") && <SelectItem value="confirmed">Confirmed</SelectItem>}
        <SelectItem value="cancelled">Cancelled</SelectItem>
      </SelectContent>
    </Select>
  );
}
