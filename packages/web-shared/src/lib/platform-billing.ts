import type {
  BillingInterval,
  PlatformPlan,
  SubscriptionPaymentMethod,
} from "../types/platform-billing";

export const subscriptionMethodLabels: Record<SubscriptionPaymentMethod, string> = {
  bkash: "bKash",
  nagad: "Nagad",
  bank_transfer: "Bank transfer",
};

export const planCharge = (plan: PlatformPlan, interval: BillingInterval) =>
  interval === "yearly" ? plan.yearlyAmount : plan.monthlyAmount;

/** BDT has 100 poisha; parse text without floating-point multiplication of fractions. */
export function bdtMinorUnits(value: string) {
  const input = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(input))
    throw new Error("Enter a valid price with up to two decimal places");
  const [whole, fraction = ""] = input.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1_000_000_000)
    throw new Error("Enter a price between 0.01 and 10,000,000 BDT");
  return amount;
}
export const formatBdt = (minor: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    currencyDisplay: "narrowSymbol",
  }).format(minor / 100);
export function billingTodayInput() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export const displayBillingDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(value.length === 10 ? `${value}T00:00:00Z` : value)
  );

/**
 * True when a billing date (YYYY-MM-DD, or a datetime) falls after today
 * (Asia/Dhaka). Paid access runs through the paidThrough date itself, so a
 * subscription whose paidThrough is today no longer has a future paid period.
 * Compare the calendar day only: a status flip to "cancelled" must not hide
 * a still-future paid period.
 */
export function isFutureBillingDate(value: string | null | undefined): boolean {
  if (!value) return false;
  return value.slice(0, 10) > billingTodayInput();
}

/**
 * Later of the still-future billing dates (paidThrough / trialEndsOn), or
 * null when neither remains. Cancel keeps access until this date and Resume
 * restores a cancelled subscription until this date, so owner and platform
 * copy must key off it — not off paidThrough alone, which is null for trials.
 */
export function latestFutureBillingDate(
  ...values: (string | null | undefined)[]
): string | null {
  const future = values.filter(
    (value): value is string => !!value && isFutureBillingDate(value),
  );
  if (!future.length) return null;
  return [...future].sort().at(-1) ?? null;
}
