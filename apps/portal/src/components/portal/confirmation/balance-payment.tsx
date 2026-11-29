"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTurfPortal } from "@/components/portal/turf-portal-scope";
import { PortalApiError, submitBookingBalance } from "@/lib/portal-bookings";
import { TrxIdSchema } from "@/validations/wallet";
import type { PublicBooking, WalletMethod } from "@/types/booking";
import { Field, WALLET_LABEL } from "../checkout/checkout-fields";
import { CopyNumber } from "../checkout/wallet-fields";
import { takaLabel } from "../checkout/checkout-totals";

type Balance = NonNullable<PublicBooking["balance"]>;

export function balanceDeadlineLabel(balance: Balance) {
  return new Intl.DateTimeFormat("en", {
    timeZone: balance.timeZone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(new Date(balance.deadline));
}

export function BalancePayment({ booking, token, onUpdated, onStale }: {
  booking: PublicBooking; token: string;
  onUpdated: (booking: PublicBooking) => void; onStale: () => void;
}) {
  const balance = booking.balance;
  if (!balance || booking.status === "cancelled" || booking.status === "no_show" || booking.status === "completed" || balance.amount <= 0) return null;
  return (
    <section aria-label="Balance payment" className="mt-4 space-y-3 rounded-lg border bg-muted/30 p-4 text-sm">
      <p className="font-semibold">Balance payment · {takaLabel(balance.amount)}</p>
      {balance.underReview ? (
        <p role="status">The venue is checking your transfer. Your slot stays reserved during review.</p>
      ) : (
        <>
          <p>Submit your balance payment before <strong>{balanceDeadlineLabel(balance)}</strong>.</p>
          {balance.wallets.length > 0 ? (
            <BalanceForm balance={balance} id={booking.id} token={token} onUpdated={onUpdated} onStale={onStale} />
          ) : booking.status === "pending" ? (
            <p>The venue must verify your advance before you can submit the balance.</p>
          ) : <p>Balance payment is unavailable. Contact the venue if you already sent it.</p>}
        </>
      )}
    </section>
  );
}

function BalanceForm({ balance, id, token, onUpdated, onStale }: {
  balance: Balance; id: string; token: string;
  onUpdated: (booking: PublicBooking) => void; onStale: () => void;
}) {
  const slug = useTurfPortal()?.slug;
  const [method, setMethod] = useState<WalletMethod | null>(null);
  const [errors, setErrors] = useState<{ reference?: string; payerNumber?: string }>({});
  const wallet = balance.wallets.find((option) => option.method === method) ?? balance.wallets[0];
  const submit = useMutation({
    mutationFn: ({ reference, payerNumber }: { reference: string; payerNumber: string }) =>
      submitBookingBalance(id, token, { method: wallet.method, reference, payerNumber }, slug),
    onSuccess: onUpdated,
    onError: (error) => {
      if (error instanceof PortalApiError && error.details?.length) {
        setErrors({
          reference: error.details.find((issue) => issue.field === "reference")?.message,
          payerNumber: error.details.find((issue) => issue.field === "payerNumber")?.message,
        });
      }
      if (error instanceof PortalApiError && ["BALANCE_NOT_AVAILABLE", "BALANCE_DEADLINE_PASSED", "BOOKING_CHANGED"].includes(error.code ?? "")) onStale();
    },
  });

  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const reference = TrxIdSchema.safeParse(values.get("reference"));
      const payerNumber = String(values.get("payerNumber")).trim();
      const fieldErrors = {
        reference: reference.success ? undefined : reference.error.issues[0]?.message,
        payerNumber: payerNumber.replace(/\D/g, "").length < 10 ? "Enter the number you sent the money from" : undefined,
      };
      setErrors(fieldErrors);
      if (reference.success && !fieldErrors.payerNumber) submit.mutate({ reference: reference.data, payerNumber });
    }}>
      {balance.wallets.length > 1 && (
        <label htmlFor="balance-wallet" className="flex flex-wrap items-center gap-2">
          Wallet
          <select id="balance-wallet" value={wallet.method}
            onChange={(event) => setMethod(event.target.value === "bkash" ? "bkash" : "nagad")}
            className="min-h-11 rounded-md border bg-background px-3">
            {balance.wallets.map(({ method }) => <option key={method} value={method}>{WALLET_LABEL[method]}</option>)}
          </select>
        </label>
      )}
      <p>Send {takaLabel(balance.amount)} to <strong className="font-mono">{wallet.number}</strong> via {WALLET_LABEL[wallet.method]}, then enter the transaction details.</p>
      <CopyNumber number={wallet.number} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="balance-reference" name="reference" label="Transaction ID (TrxID)" autoCapitalize="characters" error={errors.reference} required />
        <Field id="balance-phone" name="payerNumber" label="Number you sent from" type="tel" autoComplete="tel" error={errors.payerNumber} required />
      </div>
      {submit.error && <p role="alert" className="text-destructive">{submit.error.message}</p>}
      <button type="submit" disabled={submit.isPending} className="min-h-11 w-full rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">
        {submit.isPending ? "Submitting…" : "Submit balance payment"}
      </button>
    </form>
  );
}
