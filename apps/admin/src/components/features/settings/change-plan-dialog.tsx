"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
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
} from "@/components/ui/dialog";
import { toApiFailure } from "@/lib/api-error";
import { ownerApi } from "@/lib/owner-api";
import { displayBillingDate, formatBdt } from "@/lib/platform-billing";
import type { ApiSuccess } from "@/types/api";
import type {
  BillingInterval,
  OwnerInvoice,
  OwnerPlanChangeQuote,
  PlatformPlan,
} from "@/types/platform-billing";
import { RenewalPaymentMethods } from "./subscription-renewal";

export function ChangePlanDialog({
  plan,
  subscriptionId,
  initialInterval,
  onInvoice,
  onClose,
}: {
  plan: PlatformPlan;
  subscriptionId: string;
  initialInterval: BillingInterval;
  onInvoice: (invoice: OwnerInvoice) => Promise<void>;
  onClose: () => void;
}) {
  const [interval, setInterval] = useState(initialInterval);
  const [requestId] = useState(() => crypto.randomUUID());
  const quote = useQuery({
    queryKey: ["owner", "plan-change", subscriptionId, plan.id, interval],
    queryFn: async ({ signal }) =>
      (
        await ownerApi.post<ApiSuccess<OwnerPlanChangeQuote>>(
          "/billing/plan-change/quote",
          { subscriptionId, planId: plan.id, interval },
          { signal }
        )
      ).data.data,
    retry: false,
    staleTime: 0,
  });
  const change = useMutation({
    mutationFn: async ({ planId, versionId, price, credit }: OwnerPlanChangeQuote) =>
      (
        await ownerApi.post<ApiSuccess<OwnerInvoice>>("/billing/plan-change", {
          subscriptionId,
          planId,
          interval,
          requestId,
          versionId,
          price,
          credit,
        })
      ).data.data,
    onSuccess: onInvoice,
  });
  const invoice = change.data?.status === "void" ? undefined : change.data;
  const error = change.isError
    ? toApiFailure(change.error)
    : quote.isError
      ? toApiFailure(quote.error)
      : null;
  const quoteChanged = error?.code === "PLAN_CHANGE_QUOTE_CHANGED";
  const confirmQuote = quote.data;

  function retryQuote() {
    change.reset();
    void quote.refetch();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !change.isPending) onClose();
      }}
    >
      <ResponsiveDialogContent>
        <DialogHeader className="pr-8">
          <DialogTitle>
            {invoice?.status === "paid" ? "Plan activated" : `Change to ${plan.name}`}
          </DialogTitle>
          <DialogDescription>
            {invoice?.status === "paid"
              ? "Your new plan is active."
              : "The new billing cycle starts after payment verification or when credit covers the full price."}
          </DialogDescription>
        </DialogHeader>
        {invoice ? (
          <>
            <p className="bg-muted rounded-lg p-3 text-sm">
              Invoice <strong>{invoice.number}</strong> · {formatBdt(invoice.amount)}
            </p>
            {invoice.status !== "paid" && (
              <>
                {!!invoice.creditApplied && (
                  <p className="text-muted-foreground text-sm">
                    Pay by {displayBillingDate(invoice.dueOn)} to use this credit amount.
                  </p>
                )}
                <RenewalPaymentMethods />
              </>
            )}
          </>
        ) : (
          <>
            <fieldset disabled={change.isPending} className="grid grid-cols-2 gap-2">
              <legend className="mb-2 text-sm font-medium">Billing cycle</legend>
              {(["monthly", "yearly"] as const).map((value) => (
                <Button
                  key={value}
                  type="button"
                  className="min-h-11 capitalize"
                  variant={value === interval ? "default" : "outline"}
                  aria-pressed={value === interval}
                  onClick={() => {
                    change.reset();
                    setInterval(value);
                  }}
                >
                  {value}
                </Button>
              ))}
            </fieldset>
            {quote.isFetching ? (
              <p role="status" className="text-muted-foreground text-sm">
                Calculating credit…
              </p>
            ) : (
              quote.data && !quoteChanged && <PlanChangeTotals quote={quote.data} />
            )}
            {error && (
              <p role="alert" className="text-destructive text-sm">
                {error.error}
              </p>
            )}
          </>
        )}

        <DialogFooter className={sheetFooterClassName}>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={change.isPending}>
              {invoice ? "Done" : "Close"}
            </Button>
          </DialogClose>
          {!invoice && (quote.isError || quoteChanged) && (
            <Button type="button" disabled={quote.isFetching} onClick={retryQuote}>
              Refresh quote
            </Button>
          )}
          {!invoice && confirmQuote && !quoteChanged && (
            <Button
              type="button"
              disabled={change.isPending || quote.isFetching}
              onClick={() => change.mutate(confirmQuote)}
            >
              {change.isPending && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
              {change.isPending
                ? "Confirming…"
                : confirmQuote.amount
                  ? "Create plan change invoice"
                  : "Activate with credit"}
            </Button>
          )}
        </DialogFooter>
      </ResponsiveDialogContent>
    </Dialog>
  );
}

function PlanChangeTotals({ quote }: { quote: OwnerPlanChangeQuote }) {
  const remaining = quote.credit - quote.creditApplied;
  return (
    <dl className="bg-muted/60 grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg p-3 text-sm">
      <dt>New cycle price</dt>
      <dd className="text-right">{formatBdt(quote.price)}</dd>
      <dt>Credit from your subscription</dt>
      <dd className="text-right">{formatBdt(quote.creditApplied)}</dd>
      <dt className="font-semibold">Amount to pay</dt>
      <dd className="text-right font-semibold">{formatBdt(quote.amount)}</dd>
      {remaining > 0 && (
        <>
          <dt>Credit for future bills</dt>
          <dd className="text-right">{formatBdt(remaining)}</dd>
        </>
      )}
    </dl>
  );
}
