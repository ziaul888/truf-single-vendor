"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { PortalLink as Link, useTurfPortal } from "@/components/portal/turf-portal-scope";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Lock, Smartphone, Wallet } from "lucide-react";
import { PortalApiError, startCheckout, markLeavingForPayment, toAppPath } from "@/lib/portal-bookings";
import type { CheckoutMethod } from "@/types/booking";
import { customerSessionKey, useCustomerSession } from "@/components/portal/account/use-customer-session";
import { CustomerSignInLink } from "@/components/portal/account/customer-sign-in-dialog";
import { LinkPhoneForm } from "@/components/portal/account/link-phone-form";
import { checkoutFormSchema, CHECKOUT_FIELDS, EMAIL_REQUIRED_MESSAGE, type CheckoutFormValues } from "./checkout-schema";
import { Field, PaymentChoice } from "./checkout-fields";
import { formatSlotDate, formatSlotsParam, slotStartMinute, slotStartTime } from "@/lib/slot-format";
import { bookingSlotLimit } from "@/lib/booking-limits";
import type { PublicSlot } from "@/types/slot";
import { slotsSubtotal, takaLabel } from "./checkout-totals";
import { useCheckoutDepositWindow } from "@/hooks/useCheckoutOptions";
import { DepositWalletPicker, WalletFields } from "./wallet-fields";
import { cashDepositAmount } from "@/lib/cash-deposit";
import { PortalBottomAction } from "@/components/portal/portal-bottom-action";
import { CheckoutActionSkeleton, PaymentOptionsSkeleton, checkoutFormClass } from "@/components/portal/loading/checkout-skeleton";
import type { WalletMethod } from "@/types/booking";

interface FormError { message: string; slotTaken: boolean; myBookings?: boolean }

const CHECKOUT_ACTION_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-center text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50";
const DEPOSIT_WINDOW_CLOSED = "This slot requires full payment. If you already sent booking money, contact the venue before paying again.";

export function CheckoutForm({
  groundId, date, slots, unavailable, venueContact, initialMethod = "card",
}: {
  /** One ground and date; 1 to 4 slots, earliest first (prices in the smallest unit). */
  groundId: string; date: string; slots: PublicSlot[];
  unavailable: boolean;
  venueContact?: string;
  /** The method chosen before signing in (`?method=` on the way back). */
  initialMethod?: CheckoutMethod;
}) {
  const slug = useTurfPortal()?.slug;
  const router = useRouter();
  const queryClient = useQueryClient();
  const firstSlot = slots[0];
  const firstStart = firstSlot && slotStartTime(firstSlot);
  const { options, requireFull, cutoffPassed } = useCheckoutDepositWindow(date, firstStart);
  const maxSlots = bookingSlotLimit(options.data);
  const exceedsSlotLimit = slots.length > maxSlots;
  // Signed-in customers book on their verified phone (read-only); name and email are prefilled.
  const { data: session, isPending: sessionPending } = useCustomerSession();
  const [formError, setFormError] = useState<FormError | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [refreshingPrice, refreshPrice] = useTransition();
  const [walletConflict, setWalletConflict] = useState<{ reference: string; payerNumber: string } | null>(null);
  // Email is optional once signed in, required for a guest.
  // Booking money: a cash booking also pays a share by bKash / Nagad (null = off or an older API).
  const depositPercent = options.data?.cashDepositPercent ?? null;
  const schema = useMemo(() => checkoutFormSchema(!!session, depositPercent !== null), [session, depositPercent]);
  const [depositChoice, setDepositChoice] = useState<WalletMethod | null>(null);
  const { register, handleSubmit, watch, setValue, setError, formState: { errors, isSubmitting } } =
    useForm<CheckoutFormValues>({
      resolver: zodResolver(schema),
      defaultValues: {
        customerName: "", customerEmail: "", customerPhone: "", paymentMethod: initialMethod, reference: "", payerNumber: "", acceptTerms: false,
      },
    });

  useEffect(() => {
    if (!session) return;
    if (session.phone) setValue("customerPhone", session.phone, { shouldValidate: true });
    if (session.name && !watch("customerName")) setValue("customerName", session.name);
    if (session.email && !watch("customerEmail")) setValue("customerEmail", session.email);
  }, [session, setValue, watch]);

  // An older API without the field still takes card payments.
  const cardEnabled = !!options.data && options.data.cardEnabled !== false;
  const balanceHours = options.data?.balanceDueHours ?? 0;
  const cashEnabled = (options.data?.cashEnabled ?? false) && !requireFull;
  const balanceDeadline = balanceHours > 0 && firstStart
    ? new Date(Date.parse(`${date}T${firstStart}Z`) - balanceHours * 3_600_000).toISOString()
    : undefined;
  const deadlineLabel = balanceDeadline
    ? `${formatSlotDate(balanceDeadline.slice(0, 10))}, ${balanceDeadline.slice(11, 16)} venue time`
    : undefined;
  const wallets = options.data?.wallets ?? [];
  // The methods on offer, in display order; the choice falls back to the first one available.
  const available: CheckoutMethod[] = [
    ...(cardEnabled ? ["card" as const] : []), ...(cashEnabled ? ["cash" as const] : []), ...wallets.map((w) => w.method),
  ];
  const canPay = available.length > 0;
  const chosen = watch("paymentMethod");
  const method = available.includes(chosen) ? chosen : (available[0] ?? "card");
  const wallet = wallets.find((w) => w.method === method);
  const bookingMoneyOn = method === "cash" && depositPercent !== null;
  // The wallet for booking money: the customer's pick, else the first one available.
  const depositWallet = wallets.find((w) => w.method === depositChoice) ?? wallets[0];
  const payWallet = bookingMoneyOn ? depositWallet : wallet;
  const busy = isSubmitting || leaving || refreshingPrice;
  // Cash, bKash and Nagad need a signed-in customer (turf-api: 401 SIGN_IN_REQUIRED); card stays open to guests.
  const needsSignIn = method !== "card" && !session;
  const slotsParam = formatSlotsParam(slots.map(slotStartTime));
  const signInHref = `/sign-in?from=${encodeURIComponent(`/checkout?groundId=${groundId}&date=${date}&slots=${slotsParam}&method=${method}`)}`;

  // Keep the form's value on the method shown, so the wallet fields are validated when they apply.
  useEffect(() => {
    if (options.data && chosen !== method) setValue("paymentMethod", method);
    if (requireFull && chosen === "cash" && !walletConflict) {
      setValue("reference", "");
      setValue("payerNumber", "");
      setValue("acceptTerms", false);
    }
  }, [options.data, chosen, method, requireFull, setValue, walletConflict]);

  const onSubmit = async (values: CheckoutFormValues) => {
    if (walletConflict || unavailable || refreshingPrice || totalMinor === null) return;
    setFormError(null);
    if (exceedsSlotLimit) {
      setFormError({ message: `You can book up to ${maxSlots} slots at a time. Pick fewer slots and try again.`, slotTaken: true });
      return;
    }
    if (bookingMoneyOn && cutoffPassed()) {
      await options.refetch();
      setFormError({ message: DEPOSIT_WINDOW_CLOSED, slotTaken: false });
      return;
    }
    try {
      const { customerName, customerEmail, customerPhone, reference, payerNumber } = values;
      const result = await startCheckout({
        groundId, date, slots: slots.map((s) => ({ startHour: s.startHour, startMinute: slotStartMinute(s) })),
        customerName, customerEmail, customerPhone, paymentMethod: method,
        acceptedPrice: { slots: slots.map(({ id, price }) => ({ id, price })), total: totalMinor },
        ...(bookingMoneyOn && balanceHours > 0 && { balanceDueHours: balanceHours }),
        ...(payWallet && {
          ...(bookingMoneyOn && { depositMethod: payWallet.method }),
          reference: reference.trim().toUpperCase(), payerNumber: payerNumber.trim(),
        }),
      }, slug);
      setLeaving(true);
      if (result.checkoutUrl) {
        markLeavingForPayment(result.bookingId, 0);
        window.location.href = result.checkoutUrl;
      }
      else router.push(toAppPath(result.confirmationUrl));
    } catch (err) {
      setLeaving(false);
      if (err instanceof PortalApiError && err.code === "SLOT_PRICE_CHANGED") {
        const reference = payWallet ? values.reference.trim() : "";
        if (reference) setWalletConflict({ reference, payerNumber: values.payerNumber.trim() });
        setValue("acceptTerms", false);
        setFormError({ message: "Slot prices changed. Review the updated total before booking.", slotTaken: false });
        refreshPrice(() => router.refresh());
        await options.refetch();
        return;
      }
      showError(err);
    }
  };

  const showError = (err: unknown) => {
    if (!(err instanceof PortalApiError)) {
      setFormError({ message: "Something went wrong. Please try again.", slotTaken: false });
      return;
    }
    const fieldErrors = (err.details ?? []).filter((d) =>
      (CHECKOUT_FIELDS as readonly string[]).includes(d.field)
    );
    fieldErrors.forEach((d) => setError(d.field as (typeof CHECKOUT_FIELDS)[number], { message: d.message }));
    if (fieldErrors.length && fieldErrors.length === err.details?.length) return;
    if (err.code === "REFERENCE_ALREADY_USED") return setError("reference", { message: err.message });
    if (err.code === "EMAIL_REQUIRED") return setError("customerEmail", { message: EMAIL_REQUIRED_MESSAGE });
    if (err.code === "SIGN_IN_REQUIRED") {
      // The session ended meanwhile: drop it so the sign-in notice shows.
      queryClient.setQueryData(customerSessionKey(slug), null);
      setFormError({ message: "Please sign in to pay at the venue or by bKash / Nagad.", slotTaken: false });
    } else if (err.code === "TOO_MANY_OPEN_BOOKINGS") {
      setFormError({
        message: slug ? "You already have 3 unpaid bookings. Pay or cancel one before booking again." : "You already have 3 unpaid bookings waiting. Pay or cancel one of them first, or pay by card.",
        slotTaken: false, myBookings: true,
      });
    } else if (err.code === "TOO_MANY_SLOTS") {
      options.refetch();
      setFormError({ message: "Your selection exceeds the current booking limit. Pick fewer slots and try again.", slotTaken: true });
    } else if (err.code === "BOOKING_MONEY_WINDOW_CLOSED" || err.code === "BALANCE_TERMS_CHANGED") {
      void options.refetch();
      setValue("reference", "");
      setValue("payerNumber", "");
      setValue("acceptTerms", false);
      setFormError({ message: err.code === "BOOKING_MONEY_WINDOW_CLOSED" ? DEPOSIT_WINDOW_CLOSED : err.message, slotTaken: false });
    } else if (err.code === "SLOTS_MUST_SHARE_GROUND_DATE") {
      setFormError({ message: "All slots in one booking must be on the same ground and day.", slotTaken: true });
    } else if (err.code === "TOO_MANY_ATTEMPTS") {
      setFormError({ message: "Too many booking attempts. Please wait a few minutes and try again.", slotTaken: false });
    } else if (err.code === "SLOT_NOT_AVAILABLE") setFormError({ message: "Sorry, someone just booked one of these slots.", slotTaken: true });
    else if (err.code === "GROUND_CLOSED") setFormError({ message: "Sorry, the ground is closed on that day.", slotTaken: true });
    else setFormError({ message: err.message, slotTaken: false });
  };

  const totalMinor = options.data ? slotsSubtotal(slots) + options.data.serviceFee : null;
  const total = totalMinor === null ? null : takaLabel(totalMinor);
  const depositMinor = totalMinor !== null && depositPercent !== null ? cashDepositAmount(totalMinor, depositPercent) : null;
  const bookingMoney = totalMinor !== null && depositMinor !== null && depositPercent !== null
    ? { deposit: takaLabel(depositMinor), balance: takaLabel(totalMinor - depositMinor), percent: depositPercent, deadlineLabel }
    : undefined;
  // Booking money needs a wallet to send it to; turf-api hides cash otherwise, this guards a stale page.
  const noDepositWallet = bookingMoneyOn && !depositWallet;

  if (walletConflict) {
    return (
      <div role="alert" className="mt-8 space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
        <p className="font-semibold">The slot price changed after your wallet transfer.</p>
        <p>Contact the venue with your transfer details before making another payment.</p>
        <p>Transaction ID <span className="font-mono font-semibold">{walletConflict.reference}</span></p>
        {walletConflict.payerNumber && <p>Sender number {walletConflict.payerNumber}</p>}
        {venueContact && <a href={venueContact} className="inline-flex min-h-11 items-center font-semibold underline">Contact the venue</a>}
      </div>
    );
  }

  if (unavailable) return null;

  if (session && !session.phone) {
    return (
      <div className="mt-8 rounded-2xl border bg-card p-4 sm:p-6">
        <LinkPhoneForm />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className={checkoutFormClass}>
      {/* Sign-in gate, up front: cash / bKash / Nagad need a signed-in customer, so say so
          before the form is filled in — card works without signing in. */}
      {!session && !sessionPending && (
        <p role="status" className="rounded-lg border bg-muted/40 p-4 text-sm">
          {method !== "card" ? (
            <>
              <strong>Cash, bKash and Nagad need phone sign-in.</strong> Sign in now so your payment details aren&apos;t lost.
            </>
          ) : (
            <>Cash, bKash and Nagad need phone sign-in — card works without signing in.</>
          )}{" "}
          <CustomerSignInLink href={signInHref} className="font-semibold underline underline-offset-4">
            Sign in with phone
          </CustomerSignInLink>
        </p>
      )}
      <div>
        <h2 className="mb-4 font-bold">Your details</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="customerName" label="Full name" autoComplete="name" error={errors.customerName?.message} {...register("customerName")} />
          <Field
            id="customerPhone" label="Phone" type="tel" autoComplete="tel" readOnly={!!session}
            hint={session ? "Signed in with this number." : undefined}
            className={session ? "[&_input]:bg-muted [&_input]:opacity-80" : undefined}
            error={errors.customerPhone?.message} {...register("customerPhone")}
          />
          <Field
            id="customerEmail" label={session ? "Email (optional)" : "Email"} type="email" autoComplete="email" className="sm:col-span-2"
            hint={slug ? "Find your confirmation in My bookings." : session
              ? "Your confirmation link will be sent here. No email: no confirmation emails; find your bookings under My bookings."
              : "Your confirmation link will be sent here."}
            error={errors.customerEmail?.message} {...register("customerEmail")}
          />
        </div>
      </div>

      <div className="border-t pt-6">
        <h2 className="mb-4 flex items-center gap-2 font-bold">
          <Wallet className="h-4 w-4" /> Payment
        </h2>
        {options.isPending ? (
          <div role="status" aria-label="Loading payment options">
            <PaymentOptionsSkeleton />
          </div>
        ) : options.isLoadingError ? (
          <p role="alert" className="text-sm text-destructive">
            Couldn&apos;t load payment options.{" "}
            <button type="button" onClick={() => options.refetch()} className="underline">Try again</button>
          </p>
        ) : (
          <PaymentChoice
            value={method}
            onChange={(m) => setValue("paymentMethod", m)}
            cardEnabled={cardEnabled}
            cashEnabled={cashEnabled}
            wallets={wallets}
            holdMinutes={options.data.holdMinutes}
            depositPercent={depositPercent}
            balanceDeadline={deadlineLabel}
          />
        )}
        {requireFull && formError?.message !== DEPOSIT_WINDOW_CLOSED && (
          <p role="status" className="mt-2 text-sm text-muted-foreground">{DEPOSIT_WINDOW_CLOSED}</p>
        )}
        {/* Signed out, cash and wallets ask to sign in first, before any TrxID is typed (it would be lost on the way). */}
        {needsSignIn
          ? !sessionPending && (
              <p role="status" className="mt-4 rounded-lg border bg-muted/40 p-4 text-sm">
                Sign in to use this payment method.
                {cardEnabled && " You can pay by card without signing in."}
              </p>
            )
          : noDepositWallet
            ? <p role="alert" className="mt-4 text-sm text-destructive">Booking money can&apos;t be paid right now. Please choose another payment method or call the venue.</p>
            : payWallet && !exceedsSlotLimit && (
              <>
                {bookingMoneyOn && <DepositWalletPicker wallets={wallets} value={payWallet.method} onChange={setDepositChoice} />}
                <WalletFields
                  method={payWallet.method} number={payWallet.number} total={total}
                  bookingMoney={bookingMoneyOn ? bookingMoney : undefined} register={register} errors={errors}
                />
              </>
            )}
        {errors.paymentMethod && <p className="mt-1 text-xs text-destructive">{errors.paymentMethod.message}</p>}
      </div>

      <div>
        <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 shrink-0 accent-primary" {...register("acceptTerms")} />
          <span>
            I agree to the venue&apos;s booking and cancellation rules.
          </span>
        </label>
        {errors.acceptTerms && <p className="mt-1 text-xs text-destructive">{errors.acceptTerms.message}</p>}
      </div>

      {!options.isPending && exceedsSlotLimit && (
        <p role="alert" className="text-sm text-destructive">
          You can book up to {maxSlots} slots at a time.{" "}
          <Link href={`/grounds/${groundId}`} className="font-semibold underline">Pick fewer slots</Link>
        </p>
      )}

      {formError && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {formError.message}
          {formError.slotTaken && (
            <Link href={`/grounds/${groundId}`} className="ml-1 font-semibold underline">Pick another time</Link>
          )}
          {formError.myBookings && (
            <Link href="/my-bookings" className="ml-1 font-semibold underline">My bookings</Link>
          )}
        </div>
      )}

      {/* Sticky bar: the total is always shown (never absent) next to the one next action. */}
      <PortalBottomAction>
        <div className="flex w-full items-center gap-3">
          <div className="min-w-0 shrink-0">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="truncate text-base font-bold tabular-nums">
              {options.isPending ? "…" : total ?? "—"}
            </p>
          </div>
          <div className="min-w-0 flex-1">
            {options.isPending || (needsSignIn && sessionPending) ? (
              <CheckoutActionSkeleton />
            ) : needsSignIn ? (
              <CustomerSignInLink href={signInHref} className={CHECKOUT_ACTION_CLASS}>
                <Smartphone className="h-4 w-4 shrink-0" aria-hidden /> Sign in with phone
              </CustomerSignInLink>
            ) : (
              <button
                type="submit"
                data-football-kick
                disabled={busy || !canPay || exceedsSlotLimit || noDepositWallet || totalMinor === null}
                className={CHECKOUT_ACTION_CLASS}
              >
                {busy
                  ? <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin" aria-hidden />
                  : <Lock className="h-4 w-4 shrink-0" aria-hidden />}
                {options.data && !canPay
                  ? "Online booking unavailable"
                  : refreshingPrice ? "Updating prices…" : submitLabel(method, total, busy, bookingMoneyOn ? bookingMoney?.deposit : undefined)}
              </button>
            )}
          </div>
        </div>
      </PortalBottomAction>
    </form>
  );
}

function submitLabel(method: CheckoutMethod, total: string | null, busy: boolean, bookingMoney?: string) {
  if (busy) return method === "card" ? "Taking you to payment…" : "Reserving your slot…";
  if (method === "cash" && bookingMoney) return `Book · I've sent ${bookingMoney} booking money`;
  if (method === "cash") return total ? `Reserve · pay ${total} at the venue` : "Reserve slot";
  if (method !== "card") return total ? `Book · I've sent ${total}` : "Book slot";
  return total ? `Continue to pay ${total}` : "Continue to payment";
}
