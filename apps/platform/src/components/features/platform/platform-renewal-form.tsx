"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { usePlatformCommand } from "@/hooks/usePlatformBilling";
import {
  billingTodayInput,
  displayBillingDate,
  formatBdt,
  isFutureBillingDate,
} from "@/lib/platform-billing";
import { toApiFailure } from "@/lib/api-error";
import type { PlatformInvoice, PlatformSubscription } from "@/types/platform-billing";
import { BillingError } from "./billing-parts";
interface Props {
  userId?: string;
  subscription: PlatformSubscription;
  close: () => void;
  setBusy: (busy: boolean) => void;
}
export function PlatformRenewalForm({ userId, subscription, close, setBusy }: Props) {
  const [dueOn, setDueOn] = useState(billingTodayInput()),
    [error, setError] = useState("");
  const command = usePlatformCommand<{ dueOn: string }, PlatformInvoice>(
    userId,
    `/subscriptions/${subscription.id}/renewal-invoice`
  );
  const credit = Math.min(subscription.amount, subscription.creditBalance ?? 0);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await command.mutateAsync({ dueOn });
      close();
    } catch (err) {
      setError(toApiFailure(err).error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="bg-muted rounded-xl p-3 text-sm leading-relaxed">
        {subscription.planName}: <strong>{formatBdt(subscription.amount)}</strong> /{" "}
        {subscription.interval === "monthly" ? "month" : "year"}. Next period starts{" "}
        {subscription.paidThrough ? displayBillingDate(subscription.paidThrough) : "after payment"}.
      </p>
      {credit > 0 && (
        <p className="text-muted-foreground text-sm">
          Available credit covers {formatBdt(credit)}. Amount due{" "}
          {formatBdt(subscription.amount - credit)}.
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="renewal-due">Payment due</Label>
        <Input
          id="renewal-due"
          type="date"
          required
          min="2000-01-01"
          max="2100-12-31"
          value={dueOn}
          disabled={command.isPending}
          onChange={(e) => setDueOn(e.target.value)}
        />
      </div>
      <BillingError message={error} />
      <Button className="h-11 w-full" type="submit" disabled={command.isPending}>
        {command.isPending ? "Creating…" : "Create renewal invoice"}
      </Button>
    </form>
  );
}
/** Later of the still-future paidThrough / trialEndsOn dates, or null when neither remains. */
function resumeAccessUntil(subscription: PlatformSubscription): string | null {
  const dates = [subscription.paidThrough, subscription.trialEndsOn].filter(
    (date): date is string => isFutureBillingDate(date)
  );
  if (!dates.length) return null;
  return [...dates].sort().at(-1) ?? null;
}
export function PlatformResumeForm({ userId, subscription, close, setBusy }: Props) {
  const command = usePlatformCommand<Record<string, never>, PlatformSubscription>(
    userId,
    `/subscriptions/${subscription.id}/resume`
  );
  const accessUntil = resumeAccessUntil(subscription);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!accessUntil) return;
    setBusy(true);
    try {
      await command.mutateAsync({});
      toast.success(`Subscription resumed until ${displayBillingDate(accessUntil)}`);
      close();
    } catch {
      // The mutation error is shown inline below; the dialog stays open for retry.
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="bg-muted rounded-xl p-3 text-sm leading-relaxed">
        {accessUntil ? (
          <>
            Resume access until {displayBillingDate(accessUntil)}. This restores access until{" "}
            {displayBillingDate(accessUntil)}. It does not clear the cancellation or re-enable
            auto-renewal — the subscription still ends on that date unless a new plan is
            assigned.
          </>
        ) : (
          "This subscription has no access time remaining, so it cannot be resumed."
        )}
      </p>
      <BillingError message={command.isError ? toApiFailure(command.error).error : ""} />
      <Button
        className="h-11 w-full"
        type="submit"
        disabled={!accessUntil || command.isPending}
      >
        {command.isPending
          ? "Resuming…"
          : accessUntil
            ? `Resume access until ${displayBillingDate(accessUntil)}`
            : "Cannot resume"}
      </Button>
    </form>
  );
}
export function PlatformCancellationForm({ userId, subscription, close, setBusy }: Props) {
  const [reason, setReason] = useState(""),
    [error, setError] = useState("");
  const command = usePlatformCommand<{ reason: string }, PlatformSubscription>(
    userId,
    `/subscriptions/${subscription.id}/cancel`
  );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await command.mutateAsync({ reason });
      close();
    } catch (err) {
      setError(toApiFailure(err).error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <p className="bg-muted rounded-xl p-3 text-sm leading-relaxed">
        {subscription.trialEndsOn && isFutureBillingDate(subscription.trialEndsOn)
          ? `Ending this trial stops renewal. Access continues until the trial ends on ${displayBillingDate(subscription.trialEndsOn)}.`
          : subscription.trialEndsOn
            ? "This trial has already ended."
            : "Paid periods remain valid until their end. Unpaid invoices will be voided."}
      </p>
      <div className="space-y-2">
        <Label htmlFor="cancellation-reason">Reason</Label>
        <Textarea
          id="cancellation-reason"
          required
          minLength={5}
          maxLength={500}
          rows={3}
          value={reason}
          disabled={command.isPending}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      <BillingError message={error} />
      <Button
        className="h-11 w-full"
        variant="destructive"
        type="submit"
        disabled={reason.trim().length < 5 || command.isPending}
      >
        {command.isPending
          ? "Cancelling…"
          : subscription.trialEndsOn
            ? "End trial"
            : "Confirm cancellation"}
      </Button>
    </form>
  );
}
