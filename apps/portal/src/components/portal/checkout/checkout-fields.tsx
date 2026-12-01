"use client";

import type { InputHTMLAttributes } from "react";
import { Banknote, CreditCard, Smartphone } from "lucide-react";
import type { CheckoutMethod, CheckoutOptions } from "@/types/booking";

const INPUT_CLASS =
  "mt-1 min-h-11 w-full rounded-lg border bg-background px-3 py-2 text-base md:min-h-0 md:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function Field({
  label, id, error, hint, className, ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; error?: string; hint?: string }) {
  // Errors and hints are linked from the input, matching the sign-in form pattern
  // (id="sign-in-address-error" + aria-describedby).
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      <input id={id} aria-invalid={!!error} aria-describedby={describedBy} className={INPUT_CLASS} {...input} />
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-destructive">{error}</p>
      ) : (
        hint && <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

type Method = CheckoutMethod;

export const WALLET_LABEL = { bkash: "bKash", nagad: "Nagad" } as const;

/** Card (Stripe Checkout), cash at the venue, bKash and Nagad, each only when it's available. */
export function PaymentChoice({
  value, onChange, cardEnabled, cashEnabled, wallets, holdMinutes, depositPercent = null, balanceDeadline,
}: {
  value: Method; onChange: (m: Method) => void; cardEnabled: boolean; cashEnabled: boolean;
  wallets: CheckoutOptions["wallets"]; holdMinutes?: number;
  /** Booking money (percent of the total) a cash booking pays by bKash / Nagad; null when off. */
  depositPercent?: number | null;
  balanceDeadline?: string;
}) {
  if (!cardEnabled && !cashEnabled && wallets.length === 0) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Online booking isn&apos;t available right now. Please call the venue to book.
      </p>
    );
  }
  return (
    <div role="radiogroup" aria-label="Payment method" className="space-y-2">
      {cardEnabled && (
        <Option
          selected={value === "card"}
          onSelect={() => onChange("card")}
          icon={<CreditCard className="h-4 w-4" />}
          title="Card"
          description={`Pay securely on Stripe's checkout page.${
            holdMinutes ? ` Your slot is held for ${holdMinutes} minutes once you continue.` : ""
          }`}
        />
      )}
      {cashEnabled && (
        <Option
          selected={value === "cash"}
          onSelect={() => onChange("cash")}
          icon={<Banknote className="h-4 w-4" />}
          title={balanceDeadline ? "Pay booking money now" : "Pay at venue (cash)"}
          description={depositPercent === null
            ? "Reserve now and pay in cash when you arrive. The venue confirms your booking."
            : balanceDeadline
              ? `Pay ${depositPercent}% now by bKash or Nagad, then submit the balance before ${balanceDeadline}.`
              : `Pay ${depositPercent}% booking money by bKash / Nagad now and the rest in cash at the venue. The venue verifies your payment and confirms your booking.`}
        />
      )}
      {wallets.map(({ method, number }) => (
        <Option
          key={method}
          selected={value === method}
          onSelect={() => onChange(method)}
          icon={<Smartphone className="h-4 w-4" />}
          title={WALLET_LABEL[method]}
          description={`Send money to ${number} from your ${WALLET_LABEL[method]} app, then enter the TrxID. The venue verifies it and confirms your booking.`}
        />
      ))}
    </div>
  );
}

function Option({
  selected, onSelect, icon, title, description,
}: {
  selected: boolean; onSelect: () => void; icon: React.ReactNode; title: string; description: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left text-sm transition-colors ${
        selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "bg-muted/40 hover:bg-muted"
      }`}
    >
      <span
        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
          selected ? "border-primary" : "border-muted-foreground/50"
        }`}
      >
        {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
      </span>
      <span>
        <span className="flex items-center gap-2 font-semibold">
          {icon} {title}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}
