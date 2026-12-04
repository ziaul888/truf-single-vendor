"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CreditCard, Loader2, RefreshCw } from "lucide-react";
import {
  ResponsiveDialogContent,
  sheetFooterClassName,
} from "@/components/responsive-dialog-content";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toApiFailure } from "@/lib/api-error";
import { ownerApi } from "@/lib/owner-api";
import { displayBillingDate, formatBdt, latestFutureBillingDate, subscriptionMethodLabels } from "@/lib/platform-billing";
import type { ApiSuccess } from "@/types/api";
import type {
  OwnerBilling,
  OwnerInvoice,
  OwnerRenewalQuote,
  SubscriptionPaymentInstructions,
  SubscriptionPaymentMethod,
} from "@/types/platform-billing";
import { SettingsLoadError } from "./settings-load-state";

export function SubscriptionRenewal({
  quote,
  invoice,
  invoices,
  subscription,
  onInvoice,
}: {
  quote?: OwnerRenewalQuote | null;
  invoice?: OwnerInvoice;
  invoices: OwnerInvoice[];
  subscription?: OwnerBilling["subscription"];
  onInvoice: (invoice: OwnerInvoice) => Promise<void>;
}) {
  const [selection, setSelection] = useState<{
    invoiceId?: string;
    quote?: OwnerRenewalQuote;
  } | null>(null);
  const createInvoice = useMutation({
    mutationFn: async (input: Pick<OwnerRenewalQuote, "subscriptionId" | "periodIndex">) =>
      (await ownerApi.post<ApiSuccess<OwnerInvoice>>("/billing/renewal-invoice", input)).data.data,
    onSuccess: onInvoice,
  });
  const invoiceId = createInvoice.data?.id ?? selection?.invoiceId;
  const details = invoices.find(({ id }) => id === invoiceId);
  const selectedQuote = selection?.quote;
  const period = details ?? selectedQuote;
  const alreadyPaid = details?.status === "paid";
  const cancelled = details?.status === "void";
  // A trial (Kickoff free 14 days, trialEndsOn set, paidThrough NULL) has no
  // renewal quote. It converts via plan change — choosing a paid plan below —
  // never via a renewal invoice: a period-0 renewal would just renew the
  // free Kickoff plan for ৳0 instead of moving the owner onto paid Pro.
  const canConvertTrial =
    !!subscription &&
    !!subscription.trialEndsOn &&
    !subscription.paidThrough &&
    subscription.status !== "cancelled" &&
    !subscription.cancelAtPeriodEnd;

  function changeOpen(next: boolean) {
    if (createInvoice.isPending) return;
    if (next) {
      setSelection(invoice ? { invoiceId: invoice.id } : quote ? { quote } : null);
    } else {
      createInvoice.reset();
      setSelection(null);
    }
  }

  // Never render nothing while a subscription exists: with no quote and no
  // open invoice the owner still gets an explicit affordance — for a trial,
  // "Start paid plan" points at the plan comparison below (plan change to a
  // paid plan), otherwise a disabled Renew button with the reason why.
  if (!quote && !invoice && !selection) {
    if (canConvertTrial) {
      return (
        <Button asChild className="min-h-11">
          <a href="#compare-plans">Start paid plan</a>
        </Button>
      );
    }
    if (subscription) return <RenewUnavailable subscription={subscription} />;
    return null;
  }

  const dialogTitle = cancelled
    ? "Invoice voided"
    : alreadyPaid
      ? details.amount === 0
        ? "Renewal confirmed"
        : "Payment verified"
      : details?.planChange
        ? "Pay the invoice using an available method. The new plan starts when the platform administrator verifies the payment."
        : details
          ? "Payment instructions"
          : "Renew subscription";
  const dialogDescription = cancelled
    ? "Contact your platform administrator for help with this invoice."
    : alreadyPaid
      ? details.amount === 0
        ? "Subscription credit covered this invoice."
        : "This invoice has been paid."
      : details
        ? "Pay the invoice using an available method. Your platform administrator will verify the payment."
        : "Review the next billing period and amount before creating an invoice.";

  return (
    <Dialog open={selection !== null} onOpenChange={changeOpen}>
      {(invoice || quote) && (
        <DialogTrigger asChild>
          <Button className="min-h-11">
            {invoice ? <CreditCard aria-hidden /> : <RefreshCw aria-hidden />}
            {invoice ? "Payment instructions" : "Renew subscription"}
          </Button>
        </DialogTrigger>
      )}
      <ResponsiveDialogContent>
        <DialogHeader className="pr-8">
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>

        {period && <RenewalSummary period={period} invoice={details} />}
        {details && !alreadyPaid && !cancelled && <RenewalPaymentMethods />}
        {createInvoice.isError && (
          <p role="alert" className="text-destructive text-sm">
            {toApiFailure(createInvoice.error).error}
          </p>
        )}

        <DialogFooter className={sheetFooterClassName}>
          <DialogClose asChild>
            <Button variant="outline" disabled={createInvoice.isPending}>
              {details ? "Done" : "Close"}
            </Button>
          </DialogClose>
          {!invoiceId && selectedQuote && (
            <Button
              disabled={createInvoice.isPending}
              onClick={() =>
                createInvoice.mutate({
                  subscriptionId: selectedQuote.subscriptionId,
                  periodIndex: selectedQuote.periodIndex,
                })
              }
            >
              {createInvoice.isPending && <Loader2 className="animate-spin" aria-hidden />}
              {createInvoice.isPending ? "Creating invoice…" : "Create renewal invoice"}
            </Button>
          )}
        </DialogFooter>
      </ResponsiveDialogContent>
    </Dialog>
  );
}

function RenewUnavailable({
  subscription,
}: {
  subscription: NonNullable<OwnerBilling["subscription"]>;
}) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <Button disabled className="min-h-11">
        <RefreshCw aria-hidden />
        Renew subscription
      </Button>
      <p className="text-muted-foreground max-w-72 text-xs">
        {renewUnavailableReason(subscription)}
      </p>
    </div>
  );
}

function renewUnavailableReason(
  subscription: NonNullable<OwnerBilling["subscription"]>
): string {
  if (subscription.cancelAtPeriodEnd || subscription.status === "cancelled") {
    // Same Resume semantics as the subscription page: a cancelled sub whose
    // trial or paid period is still in the future can be resumed by the
    // platform admin, and a still-active cancelled-renewal keeps access.
    const accessUntil = latestFutureBillingDate(
      subscription.paidThrough,
      subscription.trialEndsOn,
    );
    if (accessUntil) {
      return subscription.status === "cancelled"
        ? `Your subscription was cancelled, but it can still be resumed until ${displayBillingDate(accessUntil)}. Ask your platform administrator to resume it.`
        : `Renewal is cancelled. Access continues until ${displayBillingDate(accessUntil)}. To resume, ask your platform administrator to resume the subscription.`;
    }
    return "This subscription has ended. Contact your platform administrator to set up a new subscription.";
  }
  if (subscription.status === "pending") {
    return "Your first invoice is awaiting payment confirmation. Contact your platform administrator to confirm it.";
  }
  if (subscription.status === "scheduled") {
    return `Your subscription starts on ${displayBillingDate(subscription.startDate)}. Renewal will be available after it starts.`;
  }
  if (subscription.status === "past_due") {
    return "Your subscription is past due. Contact your platform administrator to settle the outstanding amount.";
  }
  if (subscription.status === "trial_ended") {
    return "Your trial has ended. Contact your platform administrator to start a paid plan.";
  }
  if (subscription.paidThrough) {
    return `No renewal invoice is available yet. Your paid access runs until ${displayBillingDate(subscription.paidThrough)}.`;
  }
  return "No renewal invoice is available yet. Contact your platform administrator if you need to renew.";
}

function RenewalSummary({
  period,
  invoice,
}: {
  period: OwnerRenewalQuote | OwnerInvoice;
  invoice?: OwnerInvoice;
}) {
  return (
    <dl className="bg-muted/60 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 rounded-lg p-3 text-sm">
      {invoice && (
        <>
          <dt className="text-muted-foreground">Invoice</dt>
          <dd className="text-right font-medium [overflow-wrap:anywhere]">{invoice.number}</dd>
        </>
      )}
      <dt className="text-muted-foreground">
        {invoice?.planChange && invoice.status !== "paid" ? "New cycle" : "Billing period"}
      </dt>
      <dd className="text-right font-medium">
        {invoice?.planChange && invoice.status !== "paid"
          ? "Starts after payment verification"
          : `${displayBillingDate(period.periodStart)} to ${displayBillingDate(period.periodEnd)}`}
      </dd>
      <dt className="text-muted-foreground">Payment due</dt>
      <dd className="text-right font-medium">{displayBillingDate(period.dueOn)}</dd>
      {!!period.creditApplied && (
        <>
          <dt className="text-muted-foreground">Credit applied</dt>
          <dd className="text-right font-medium">{formatBdt(period.creditApplied)}</dd>
        </>
      )}
      <dt className="text-muted-foreground">Amount</dt>
      <dd className="text-right font-semibold tabular-nums">{formatBdt(period.amount)}</dd>
    </dl>
  );
}

export function RenewalPaymentMethods() {
  const instructions = useQuery({
    queryKey: ["owner-applications", "payment-methods"],
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/v1/owner-applications/payment-methods", { signal });
      if (!response.ok) throw new Error("Could not load payment instructions");
      return ((await response.json()) as ApiSuccess<SubscriptionPaymentInstructions>).data;
    },
    retry: false,
  });
  if (instructions.isPending)
    return (
      <p role="status" className="text-muted-foreground text-sm">
        Loading payment instructions…
      </p>
    );
  if (instructions.isError)
    return (
      <SettingsLoadError what="payment instructions" onRetry={() => void instructions.refetch()} />
    );

  const methods = (Object.keys(subscriptionMethodLabels) as SubscriptionPaymentMethod[]).filter(
    (method) => instructions.data[method]
  );
  if (!methods.length)
    return (
      <p className="text-muted-foreground text-sm">
        Share the invoice number with your platform administrator to get payment instructions.
      </p>
    );

  return (
    <div className="space-y-3">
      <dl className="divide-y rounded-lg border px-3 text-sm">
        {methods.map((method) => (
          <div key={method} className="space-y-1 py-2.5">
            <dt className="font-semibold">{subscriptionMethodLabels[method]}</dt>
            <dd className="text-muted-foreground wrap-break-word whitespace-pre-wrap">
              {instructions.data[method]}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground text-sm">
        After paying, share the invoice number, payment method and transaction reference with your
        platform administrator.
      </p>
    </div>
  );
}
