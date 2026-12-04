"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Layers3, ReceiptText } from "lucide-react";
import { PlanFeaturesList } from "@/components/plan-features-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ownerApi } from "@/lib/owner-api";
import { displayBillingDate, formatBdt, isFutureBillingDate, latestFutureBillingDate } from "@/lib/platform-billing";
import type { ApiSuccess } from "@/types/api";
import type { OwnerUser } from "@/types/owner";
import type {
  InvoiceStatus,
  OwnerBilling,
  OwnerInvoice,
  PlatformPlan,
  SubscriptionStatus,
} from "@/types/platform-billing";
import { SettingsLoadError, SettingsLoading } from "./settings-load-state";
import { SettingsPageHeader } from "./settings-page-header";
import { SubscriptionRenewal } from "./subscription-renewal";
import { ChangePlanDialog } from "./change-plan-dialog";

const statusLabels = {
  pending: "Awaiting payment",
  scheduled: "Scheduled",
  active: "Active",
  trialing: "On trial",
  trial_ended: "Trial ended",
  past_due: "Past due",
  cancelled: "Cancelled",
  issued: "Unpaid",
  overdue: "Overdue",
  paid: "Paid",
  void: "Voided",
} satisfies Record<SubscriptionStatus | InvoiceStatus, string>;

export function OwnerSubscription({ owner }: { owner: OwnerUser }) {
  const queryClient = useQueryClient();
  const billingKey = ["owner", owner.id, owner.tenant.id, "billing"];
  const billing = useQuery({
    queryKey: billingKey,
    queryFn: async ({ signal }) =>
      (await ownerApi.get<ApiSuccess<OwnerBilling>>("/billing", { signal })).data.data,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: ({ state }) =>
      state.data?.invoices.some(
        (invoice) =>
          invoice.planChange && (invoice.status === "issued" || invoice.status === "overdue")
      )
        ? 20_000
        : false,
  });
  const account = billing.data;
  const currentSubscription = account?.subscription;
  const comparePlansLink = useRef<HTMLAnchorElement>(null);
  const [changePlan, setChangePlan] = useState<{
    plan: PlatformPlan;
    subscription: NonNullable<OwnerBilling["subscription"]>;
  } | null>(null);
  const unpaidInvoice = account?.invoices.find(
    (invoice) =>
      invoice.subscriptionId === account.subscription?.id &&
      (invoice.status === "issued" || invoice.status === "overdue")
  );
  const activeSubscriptionId = currentSubscription?.id;
  useEffect(() => {
    if (activeSubscriptionId) void queryClient.invalidateQueries({ queryKey: ["owner", "me"] });
  }, [activeSubscriptionId, queryClient]);

  async function updateInvoice(invoice: OwnerInvoice) {
    await queryClient.cancelQueries({ queryKey: billingKey });
    queryClient.setQueryData<OwnerBilling>(billingKey, (cached) => {
      if (!cached) return cached;
      return {
        ...cached,
        renewal: null,
        invoices: [invoice, ...cached.invoices.filter((item) => item.id !== invoice.id)].slice(
          0,
          12
        ),
      };
    });
    await queryClient.invalidateQueries({ queryKey: billingKey });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-2">
      <SettingsPageHeader
        title="Subscription"
        description={`Plan and billing for ${owner.tenant.name}`}
      >
        {account && (
          <SubscriptionRenewal
            quote={account.renewal}
            invoice={unpaidInvoice}
            invoices={account.invoices}
            subscription={currentSubscription}
            onInvoice={updateInvoice}
          />
        )}
        <Button asChild variant="outline" className="min-h-11">
          <a ref={comparePlansLink} href="#compare-plans">
            Compare plans <ArrowDown aria-hidden />
          </a>
        </Button>
      </SettingsPageHeader>

      {owner.tenant.status === "suspended" && (
        <p className="bg-muted rounded-lg border p-4 text-sm">
          This turf is suspended. Contact your platform administrator to restore access.
        </p>
      )}

      {billing.isPending ? (
        <div role="status" aria-label="Loading subscription">
          <SettingsLoading />
        </div>
      ) : billing.isError ? (
        <SettingsLoadError what="subscription details" onRetry={() => void billing.refetch()} />
      ) : (
        <>
          <CurrentPlan
            subscription={billing.data.subscription}
            features={billing.data.subscription?.features ?? owner.tenant.features}
          />
          <SubscriptionInvoices {...billing.data} hasOpenInvoice={Boolean(unpaidInvoice)} />
        </>
      )}

      <PlanComparison
        currentPlanId={currentSubscription?.planId}
        onChangePlan={
          currentSubscription?.canChangePlan && !unpaidInvoice
            ? (plan) => setChangePlan({ plan, subscription: currentSubscription })
            : undefined
        }
        pendingPlanChange={unpaidInvoice?.planChange ? unpaidInvoice.planName : undefined}
        hasOpenInvoice={!!unpaidInvoice}
      />
      {changePlan && (
        <ChangePlanDialog
          plan={changePlan.plan}
          subscriptionId={changePlan.subscription.id}
          initialInterval={changePlan.subscription.interval}
          onInvoice={updateInvoice}
          onClose={() => {
            setChangePlan(null);
            requestAnimationFrame(() => comparePlansLink.current?.focus());
          }}
        />
      )}
    </div>
  );
}

function CurrentPlan({
  subscription,
  features,
}: {
  subscription: OwnerBilling["subscription"];
  features: OwnerUser["tenant"]["features"];
}) {
  const trialEndsOn = subscription?.trialEndsOn;
  // Key the reassurance off the remaining period, not the status or
  // paidThrough alone: the trial-aware cancel keeps a trial/paid sub
  // "active" with cancelAtPeriodEnd while its trial or paid period is
  // still in the future, and access continues until then. (A stored
  // "cancelled" row keeps the old paidThrough-only reassurance: it has
  // no access until an admin resumes it.)
  const accessUntil = latestFutureBillingDate(
    subscription?.paidThrough,
    subscription?.trialEndsOn,
  );
  const renewalCancelledButPaid =
    !!subscription &&
    ((subscription.cancelAtPeriodEnd && !!accessUntil) ||
      (subscription.status === "cancelled" &&
        !!subscription.paidThrough &&
        isFutureBillingDate(subscription.paidThrough)));

  return (
    <section
      aria-labelledby="current-plan"
      className="bg-card overflow-hidden rounded-xl border shadow-xs"
    >
      <div className="bg-primary/5 flex flex-wrap items-start justify-between gap-3 border-b p-4 sm:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-lg">
            <Layers3 className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="current-plan" className="text-muted-foreground text-sm font-medium">
              Current plan
            </h2>
            <p className="text-xl font-bold wrap-break-word">
              {subscription?.planName ?? "No plan assigned"}
            </p>
          </div>
        </div>
        {subscription && (
          <Badge variant="outline" className="bg-background">
            {statusLabels[subscription.status]}
          </Badge>
        )}
      </div>

      {subscription ? (
        <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <dl className="bg-muted/50 grid grid-cols-2 gap-4 rounded-lg border p-3 sm:p-4">
              <BillingFact
                label={trialEndsOn ? "Trial price" : "Agreed price"}
                value={trialEndsOn ? "Free" : formatBdt(subscription.amount)}
              />
              <BillingFact
                label={trialEndsOn ? "Trial ends" : "Billing cycle"}
                value={
                  trialEndsOn
                    ? displayBillingDate(trialEndsOn)
                    : subscription.interval === "monthly"
                      ? "Monthly"
                      : "Yearly"
                }
              />
              <BillingFact label="Start date" value={displayBillingDate(subscription.startDate)} />
              {!trialEndsOn && (
                <BillingFact
                  label="Paid until"
                  value={
                    subscription.paidThrough
                      ? displayBillingDate(subscription.paidThrough)
                      : "No payment recorded"
                  }
                />
              )}
              {!!subscription.creditBalance && (
                <BillingFact
                  label="Available credit"
                  value={formatBdt(subscription.creditBalance)}
                />
              )}
            </dl>
            {renewalCancelledButPaid && accessUntil && (
              <p className="text-muted-foreground text-sm">
                Renewal is cancelled. Access continues until{" "}
                {displayBillingDate(accessUntil)}.
              </p>
            )}
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Included in your plan</h3>
            <PlanFeaturesList features={features} />
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground p-4 text-sm sm:p-6">
          Compare plans below and contact your platform administrator to set up a subscription.
        </p>
      )}
    </section>
  );
}

function SubscriptionInvoices({
  subscription,
  invoices,
  renewal,
  hasOpenInvoice,
}: OwnerBilling & { hasOpenInvoice: boolean }) {
  const nextStep = hasOpenInvoice
    ? "Your subscription updates after the platform administrator verifies the payment."
    : renewal
      ? "Create an invoice to renew for the next billing period."
      : renewalNote(subscription);

  return (
    <section
      aria-labelledby="subscription-invoices"
      className="bg-card space-y-4 rounded-xl border p-4 shadow-xs sm:p-6"
    >
      <div className="space-y-1">
        <h2 id="subscription-invoices" className="flex items-center gap-2 font-semibold">
          <ReceiptText className="text-muted-foreground size-4" aria-hidden />
          Invoices and renewal
        </h2>
        {nextStep && <p className="text-muted-foreground text-sm">{nextStep}</p>}
      </div>
      {invoices.length ? (
        <ul className="divide-y border-t">
          {invoices.map((invoice) => (
            <li
              key={invoice.id}
              className="grid gap-2 py-3 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4"
            >
              <div className="min-w-0 text-sm wrap-break-word">
                <p className="font-medium">{invoice.number}</p>
                <p className="text-muted-foreground">
                  {invoice.planName} ·{" "}
                  {invoice.planChange && invoice.status !== "paid"
                    ? invoice.status === "void"
                      ? "Plan change"
                      : "Starts after payment verification"
                    : `${displayBillingDate(invoice.periodStart)} to ${displayBillingDate(invoice.periodEnd)}`}
                </p>
              </div>
              <div className="text-sm sm:text-right">
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className="font-semibold tabular-nums">{formatBdt(invoice.amount)}</span>
                  <Badge variant="outline">{statusLabels[invoice.status]}</Badge>
                </div>
                <p className="text-muted-foreground mt-1">
                  Due {displayBillingDate(invoice.dueOn)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground border-t pt-4 text-sm">No invoices yet.</p>
      )}
    </section>
  );
}

function renewalNote(subscription: OwnerBilling["subscription"]) {
  if (!subscription) return null;
  if (subscription.cancelAtPeriodEnd || subscription.status === "cancelled") {
    // A cancelled subscription whose trial or paid period is still in the
    // future is resumable by the platform admin (Resume restores it with
    // cancelAtPeriodEnd kept); it does not need a brand-new subscription.
    // A still-active row with cancelAtPeriodEnd keeps access until then.
    const accessUntil = latestFutureBillingDate(
      subscription.paidThrough,
      subscription.trialEndsOn,
    );
    if (accessUntil) {
      return subscription.status === "cancelled"
        ? `Your subscription was cancelled, but it can still be resumed until ${displayBillingDate(accessUntil)}. Ask your platform administrator to resume it.`
        : `Renewal is cancelled. Access continues until ${displayBillingDate(accessUntil)}. To resume, ask your platform administrator to resume the subscription.`;
    }
    return "Your subscription has ended. Contact your platform administrator to set up a new subscription.";
  }
  if (subscription.trialEndsOn) {
    // The trial owner converts by choosing a paid plan below (plan change);
    // a renewal invoice would only renew the free trial plan.
    return subscription.status === "trial_ended"
      ? `Your free trial ended on ${displayBillingDate(subscription.trialEndsOn)}. Choose a paid plan below to start — your platform administrator verifies the payment.`
      : `Your free trial ends on ${displayBillingDate(subscription.trialEndsOn)}. Choose a paid plan below to start — your platform administrator verifies the payment.`;
  }
  if (subscription.status === "pending") {
    return "Contact your platform administrator to confirm your first invoice and payment.";
  }
  return null;
}

function PlanComparison({
  currentPlanId,
  onChangePlan,
  pendingPlanChange,
  hasOpenInvoice,
}: {
  currentPlanId?: string;
  onChangePlan?: (plan: PlatformPlan) => void;
  pendingPlanChange?: string;
  hasOpenInvoice: boolean;
}) {
  const plans = useQuery({
    queryKey: ["owner-applications", "plans"],
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/v1/owner-applications/plans", {
        signal,
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Could not load available plans");
      return ((await response.json()) as ApiSuccess<PlatformPlan[]>).data;
    },
    retry: false,
  });

  return (
    <section
      id="compare-plans"
      aria-labelledby="compare-plans-heading"
      className="scroll-mt-4 space-y-4"
    >
      <div className="space-y-1">
        <h2 id="compare-plans-heading" className="text-lg font-semibold">
          Compare plans
        </h2>
        {pendingPlanChange && (
          <p className="text-muted-foreground text-sm">
            Change to {pendingPlanChange} is awaiting payment verification.
          </p>
        )}
        {hasOpenInvoice && !pendingPlanChange && (
          <p className="text-muted-foreground text-sm">Resolve the open invoice to change plans.</p>
        )}
      </div>
      {plans.isPending ? (
        <div role="status" aria-label="Loading available plans">
          <SettingsLoading />
        </div>
      ) : plans.isError ? (
        <SettingsLoadError what="available plans" onRetry={() => void plans.refetch()} />
      ) : plans.data.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
          No plans are currently listed.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {plans.data.map((plan) => (
            <article key={plan.id} className="bg-card space-y-4 rounded-xl border p-4 shadow-xs">
              <div className="space-y-1 wrap-break-word">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{plan.name}</h3>
                  {plan.id === currentPlanId && <Badge variant="outline">Current plan</Badge>}
                </div>
                {plan.description && (
                  <p className="text-muted-foreground text-sm">{plan.description}</p>
                )}
              </div>
              <dl className="bg-muted/50 grid grid-cols-2 gap-3 rounded-lg p-3">
                {plan.trialDays ? (
                  <BillingFact label="Trial" value={`Free for ${plan.trialDays} days`} />
                ) : (
                  <>
                    <BillingFact label="Monthly" value={formatBdt(plan.monthlyAmount)} />
                    <BillingFact label="Yearly" value={formatBdt(plan.yearlyAmount)} />
                  </>
                )}
              </dl>
              <PlanFeaturesList features={plan.features} />
              {onChangePlan && !plan.trialDays && plan.id !== currentPlanId && (
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto min-h-11 w-full whitespace-normal"
                  onClick={() => onChangePlan(plan)}
                >
                  Change to {plan.name}
                </Button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function BillingFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 wrap-break-word">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-1 text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
