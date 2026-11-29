import type {
  Booking, BookingEventType, BookingStatus, PaymentMethod, PaymentStatus, WalletPayment,
} from "@/types/booking";
import { toMinorUnits } from "@/lib/ground-format";
import { slotEndHours, slotPriceLabel, slotStartHours, venueHourNow, venueToday, type SlotTimes } from "@/lib/slot-format";
import { bookingSlots } from "@/lib/booking-slots";

type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

export function bookingStatusVariant(status: BookingStatus): BadgeVariant {
  if (status === "confirmed") return "default";
  if (status === "pending") return "secondary";
  if (status === "cancelled" || status === "no_show") return "destructive";
  return "outline";
}

export function paymentStatusVariant(status: PaymentStatus): BadgeVariant {
  if (status === "paid") return "default";
  if (status === "partial") return "secondary";
  if (status === "failed") return "destructive";
  return "outline";
}

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
  no_show: "No-show",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  partial: "Partial",
  paid: "Paid",
  refunded: "Refunded",
  failed: "Failed",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  card: "Card",
  cash: "Cash",
  bank_transfer: "Bank transfer",
  bkash: "bKash",
  nagad: "Nagad",
};

export const EVENT_LABEL: Record<BookingEventType, string> = {
  created: "Booking created",
  payment_received: "Payment received",
  confirmed: "Booking confirmed",
  cancelled: "Booking cancelled",
  refunded: "Refund issued",
  email_sent: "Email sent",
  completed: "Booking completed",
  cancel_requested: "Cancellation requested",
  no_show: "Marked no-show",
};

export const EVENT_DOT_CLASS: Record<BookingEventType, string> = {
  created: "bg-blue-500",
  payment_received: "bg-green-500",
  confirmed: "bg-emerald-500",
  cancelled: "bg-red-500",
  refunded: "bg-red-400",
  email_sent: "bg-purple-500",
  completed: "bg-gray-400",
  cancel_requested: "bg-amber-500",
  no_show: "bg-orange-500",
};

/**
 * Event details are stored with amounts in the smallest unit ("Received 50000 by cash",
 * "No-show: 60000 due written off"); this shows them in taka ("Received ৳ 500 by cash").
 */
export const eventDetailLabel = (detail: string) =>
  detail
    .replace(/\b(Received|Paid|Refunded) (\d+)\b/g, (_, verb: string, minor: string) => `${verb} ${slotPriceLabel(Number(minor))}`)
    .replace(/\b(\d+) due written off\b/g, (_, minor: string) => `${slotPriceLabel(Number(minor))} due written off`);

/** "৳ 1,500" from whole currency units (form values). */
export const takaLabel = (major: number) => slotPriceLabel(toMinorUnits(major));

/** The statuses turf-api will still cancel; completed, cancelled and no-show ones it won't. */
export const isCancellableStatus = (b: Pick<Booking, "status">) => b.status === "pending" || b.status === "confirmed";

/** Portal card bookings confirm when Stripe payment succeeds; staff can't confirm them by hand. */
export const isAwaitingCardPayment = (b: Pick<Booking, "source" | "payAtVenue" | "status" | "walletPayment">) =>
  b.status === "pending" && b.source === "portal" && !b.payAtVenue && !b.walletPayment;

/** A portal bKash / Nagad payment staff still have to check in their own app (Verify or Reject). */
export const isAwaitingWalletVerification = (b: Pick<Booking, "status" | "walletPayment">) =>
  b.status === "pending" && b.walletPayment?.status === "pending";

/** A portal cash booking that also sent booking money by bKash / Nagad: the balance is paid in cash at the venue. */
export const hasBookingMoney = (b: Pick<Booking, "payAtVenue" | "walletPayment">) => b.payAtVenue && b.walletPayment !== null;

/** What is left to pay at the venue after the booking money (display only; turf-api owns `due`). */
export const bookingMoneyBalance = (b: Pick<Booking, "total">, payment: Pick<WalletPayment, "amount">) =>
  Math.max(0, b.total - payment.amount);

/** The slot has started, venue time (a no-show can only be marked from then). */
export const slotHasStarted = (slot: Pick<Booking["slot"], "date"> & SlotTimes) => {
  const today = venueToday();
  return slot.date < today || (slot.date === today && venueHourNow() >= slotStartHours(slot));
};

/** Every slot of the booking has ended, venue time: it has taken place. */
export const bookingHasEnded = (b: Pick<Booking, "slot" | "slots">) => {
  const slots = bookingSlots(b);
  const today = venueToday();
  // A booking's slots are all on one date (turf-api), so the first one's date is the booking's.
  if (slots[0]!.date !== today) return slots[0]!.date < today;
  return venueHourNow() >= Math.max(...slots.map(slotEndHours));
};

/**
 * "Cancel" / "Cancel & Refund": pending or confirmed, and the booking has not taken place yet —
 * turf-api answers 409 BOOKING_COMPLETED once the last slot has ended. Its one exception holds here
 * too: an unverified bKash / Nagad payment can still be rejected afterwards, through the same action.
 */
export const isCancellable = (b: Pick<Booking, "status" | "slot" | "slots" | "walletPayment">) =>
  isCancellableStatus(b) && (!bookingHasEnded(b) || isAwaitingWalletVerification(b));

/**
 * "Mark no-show": pending, confirmed or completed, once the slot has started. Not while a card
 * checkout is in Stripe or a bKash / Nagad payment is waiting to be verified (verify or reject it first).
 */
export const canMarkNoShow = (b: Pick<Booking, "status" | "slot" | "source" | "payAtVenue" | "walletPayment">) =>
  (b.status === "pending" || b.status === "confirmed" || b.status === "completed")
  && slotHasStarted(b.slot) && !isAwaitingCardPayment(b) && !isAwaitingWalletVerification(b);

/** Money is due and staff may take it: not while a card or bKash / Nagad payment is still on its way. */
export const canCollectPayment = (b: Pick<Booking, "due" | "source" | "payAtVenue" | "status" | "walletPayment">) =>
  b.due > 0 && b.status !== "cancelled" && !isAwaitingCardPayment(b) && !isAwaitingWalletVerification(b);

export function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diff / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
