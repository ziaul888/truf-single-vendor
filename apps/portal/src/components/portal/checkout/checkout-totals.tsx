"use client";

import { fromMinorUnits } from "@/lib/ground-format";
import { slotStartTime, slotTimeLabel } from "@/lib/slot-format";
import type { PublicSlot } from "@/types/slot";
import { useCheckoutOptions } from "@/hooks/useCheckoutOptions";
import { cashDepositAmount } from "@/lib/cash-deposit";

/** "৳1,550" from an amount in the smallest unit. */
export const takaLabel = (minor: number) => `৳${fromMinorUnits(minor).toLocaleString()}`;

/** Sum of the slot prices (smallest unit); the service fee is added once on top. */
export const slotsSubtotal = (slots: Pick<PublicSlot, "price">[]) => slots.reduce((sum, s) => sum + s.price, 0);

/** Price lines for the summary sidebar: one per slot, the service fee from turf-api once, and the total. */
export function CheckoutTotals({ slots }: { slots: PublicSlot[] }) {
  const { data: options, isPending, isLoadingError } = useCheckoutOptions();
  const fee = options ? takaLabel(options.serviceFee) : isPending ? "…" : "—";
  const total = options ? takaLabel(slotsSubtotal(slots) + options.serviceFee) : isPending ? "…" : "—";

  const minimum = options?.balanceCheckoutMinimum;
  const first = slots[0];
  const tooLateForDeposit = minimum && first && `${first.date}T${slotStartTime(first)}` <= `${minimum.date}T${minimum.time}`;
  const depositPercent = options?.cashEnabled && !tooLateForDeposit ? (options.cashDepositPercent ?? null) : null;

  return (
    <div className="mt-4 space-y-1.5 border-t pt-4 text-sm">
      {slots.map((s) => (
        <Line key={`${s.startHour}:${s.startMinute ?? s.startTime}`} label={`${slotTimeLabel(s)}${s.isPeak ? " (peak)" : ""}`} value={takaLabel(s.price)} />
      ))}
      <Line label="Service fee" value={fee} />
      <Line label="Total" value={total} bold />
      {options && depositPercent !== null && (
        <p className="text-xs text-muted-foreground">
          With booking money, send {takaLabel(cashDepositAmount(slotsSubtotal(slots) + options.serviceFee, depositPercent))} ({depositPercent}%)
          booking money by bKash / Nagad when you book. {(options.balanceDueHours ?? 0) > 0
            ? `The balance is due ${options.balanceDueHours} hours before the first slot.`
            : "Pay the rest in cash at the venue."}
        </p>
      )}
      {isLoadingError && <p className="text-xs text-destructive">Couldn&apos;t load the service fee.</p>}
    </div>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "border-t pt-2 text-base font-bold" : ""}`}>
      <span className={bold ? "" : "text-muted-foreground"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}
