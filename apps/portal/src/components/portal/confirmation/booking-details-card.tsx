import { Map } from "lucide-react";
import type { PublicBooking } from "@/types/booking";
import { fromMinorUnits } from "@/lib/ground-format";
import { bookingSlots } from "@/lib/booking-slots";
import { formatSlotRange, slotCountLabel, slotStartTime, slotTimeLabel } from "@/lib/slot-format";
import { FormatBadge } from "@/components/portal/format-badge";
import { PAYMENT_STATUS_LABEL, WALLET_NAME, hasBookingMoney, isUnderReview, type ConfirmationState } from "./confirmation-state";
import { confirmationCardClass, confirmationCardHeaderClass, confirmationCardTotalsClass } from "./confirmation-frame";

const STATUS_PILL: Record<ConfirmationState, { label: string; className: string }> = {
  confirming: { label: "Processing", className: "bg-warning/15 [&>span]:bg-warning" },
  unpaid: { label: "Awaiting payment", className: "bg-warning/15 [&>span]:bg-warning" },
  reserved: { label: "Pending", className: "bg-warning/15 [&>span]:bg-warning" },
  verifying: { label: "Verifying payment", className: "bg-warning/15 [&>span]:bg-warning" },
  confirmed: { label: "Confirmed", className: "bg-success/15 [&>span]:bg-success" },
  completed: { label: "Completed", className: "bg-muted [&>span]:bg-muted-foreground" },
  no_show: { label: "No-show", className: "bg-destructive/15 [&>span]:bg-destructive" },
  cancelled: { label: "Cancelled", className: "bg-destructive/15 [&>span]:bg-destructive" },
};

const taka = (minor: number) => `৳${fromMinorUnits(minor).toLocaleString()}`;

/** "Paid · cash at venue", "Unpaid · bKash, being verified". */
function paymentLabel(b: PublicBooking) {
  const status = PAYMENT_STATUS_LABEL[b.paymentStatus];
  const w = b.walletPayment;
  if (b.balance) return b.balance.underReview ? "Balance payment · being verified" : status;
  if (b.payAtVenue && !w) return `${status} · cash at venue`;
  if (!w) return status;
  if (b.payAtVenue && (w.status === "pending" || w.status === "succeeded")) {
    return w.status === "pending"
      ? `Booking money · ${WALLET_NAME[w.method]}, being verified`
      : `Booking money paid · ${WALLET_NAME[w.method]}, rest in cash at venue`;
  }
  return w.status === "pending" ? `${WALLET_NAME[w.method]} · being verified` : `${status} · ${WALLET_NAME[w.method]}`;
}

export function BookingDetailsCard({
  booking: b, state, venueName, children,
}: {
  booking: PublicBooking; state: ConfirmationState; venueName: string; children?: React.ReactNode;
}) {
  const pill = STATUS_PILL[state];
  const slots = bookingSlots(b);
  const day = new Date(`${b.slot.date}T00:00:00`);
  return (
    <article aria-label="Booking details" className={confirmationCardClass}>
      <div className={confirmationCardHeaderClass}>
        <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
          {/* Same compact date block as the My bookings rows, next to the ground name. */}
          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-muted sm:h-14 sm:w-14">
            <span className="text-base font-extrabold leading-none sm:text-lg">{day.getDate()}</span>
            <span className="mt-0.5 text-[11px] font-semibold uppercase leading-none text-muted-foreground">
              {day.toLocaleDateString("en-US", { month: "short" })}
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold [overflow-wrap:anywhere] sm:text-lg">{b.ground.name}</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span className="[overflow-wrap:anywhere]">{venueName}</span>
              {b.ground.format && <FormatBadge format={b.ground.format} className="bg-muted text-muted-foreground" />}
            </div>
            {b.ground.address && <p className="mt-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">{b.ground.address}</p>}
          </div>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${pill.className}`}>
          <span className="size-1.5 shrink-0 rounded-full" aria-hidden />
          {pill.label}
        </span>
      </div>

      {/* Two stats now that the date lives in the header as a date block. */}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-4 border-y bg-muted/35 px-4 py-4 text-sm sm:px-6">
        <Stat label="Booking reference" value={b.bookingNumber} />
        <Stat label={slots.length > 1 ? `Time · ${slotCountLabel(slots.length)}` : "Time"} value={formatSlotRange(slots)} />
      </dl>

      <dl className={confirmationCardTotalsClass}>
        {b.slots && slots.length > 1 ? (
          b.slots.map((s) => (
            <Line key={slotStartTime(s)} label={slotTimeLabel(s)} value={taka(s.price)} />
          ))
        ) : (
          <Line label="Slot" value={taka(b.amount)} />
        )}
        <Line label="Service fee" value={taka(b.serviceFee)} />
        <Line label="Total" value={taka(b.total)} bold />
        {b.walletPayment && !b.balance?.underReview && hasBookingMoney(b) && isUnderReview(b) && (
          <>
            <Line label="Booking money" value={`${taka(b.walletPayment.amount)} · being verified`} />
            <Line label={b.balance ? "Balance after verification" : "To pay at the venue"} value={taka(Math.max(0, b.total - b.walletPayment.amount))} bold />
          </>
        )}
        {b.paid > 0 && b.due > 0 && !isUnderReview(b) && (
          <>
            <Line label="Paid" value={taka(b.paid)} />
            <Line label={b.payAtVenue && !b.balance ? "Due at the venue" : "Due"} value={taka(b.due)} bold />
          </>
        )}
        <Line label="Payment" value={paymentLabel(b)} />
        {b.walletPayment?.reference && <Line label="TrxID" value={b.walletPayment.reference} />}
      </dl>

      <div className="border-t px-4 pb-4 empty:hidden sm:px-6">
        {b.ground.address && state !== "cancelled" && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.ground.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold hover:bg-muted"
          >
            <Map className="size-4" aria-hidden /> Get directions
          </a>
        )}
        {children}
      </div>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 max-sm:last:col-span-2">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-semibold tabular-nums [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-3 ${bold ? "border-t pt-2.5 text-base font-bold" : ""}`}>
      <dt className={bold ? "" : "text-muted-foreground"}>{label}</dt>
      <dd className="min-w-0 text-right tabular-nums [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}
