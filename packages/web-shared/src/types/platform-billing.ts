import type { Paginated } from "./api";
import type { PlanFeature } from "../lib/plan-features";
export interface PlatformPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  version: number;
  currency: "bdt";
  monthlyAmount: number;
  yearlyAmount: number;
  trialDays?: number | null;
  features?: PlanFeature[];
  createdAt: string;
}
export type SubscriptionStatus =
  | "pending"
  | "scheduled"
  | "active"
  | "trialing"
  | "trial_ended"
  | "past_due"
  | "cancelled";
export type InvoiceStatus = "issued" | "overdue" | "paid" | "void";
export type BillingInterval = "monthly" | "yearly";
export type SubscriptionPaymentMethod = "bkash" | "nagad" | "bank_transfer";
export type SubscriptionPaymentInstructions = Record<SubscriptionPaymentMethod, string>;
export interface PlatformSubscription {
  id: string;
  tenantId: string;
  tenant: { id: string; name: string; slug: string };
  planName: string;
  planVersionId: string;
  interval: BillingInterval;
  currency: "bdt";
  amount: number;
  creditBalance?: number;
  startDate: string;
  paidThrough: string | null;
  trialEndsOn?: string | null;
  status: SubscriptionStatus;
  cancelAtPeriodEnd: boolean;
  cancellationRequestedAt: string | null;
  cancelReason: string | null;
  canRenew: boolean;
  openInvoiceCount: number;
  createdAt: string;
}
export interface PlatformInvoice {
  id: string;
  number: string;
  tenantId: string;
  tenant: { id: string; name: string; slug: string };
  subscriptionId: string;
  periodIndex: number;
  periodStart: string;
  periodEnd: string;
  dueOn: string;
  planName: string;
  interval: BillingInterval;
  currency: "bdt";
  amount: number;
  creditApplied?: number;
  planChange?: boolean;
  status: InvoiceStatus;
  createdAt: string;
  receipt: {
    id: string;
    method: "bkash" | "nagad" | "bank_transfer";
    reference: string;
    amount: number;
    currency: string;
    receivedOn: string;
    createdAt: string;
    recordedBy: { id: string; name: string };
  } | null;
}
export interface TenantBilling {
  subscription: PlatformSubscription | null;
  recentInvoices: PlatformInvoice[];
}
export interface OwnerBilling {
  subscription:
    | (Pick<
        PlatformSubscription,
        | "id"
        | "planName"
        | "interval"
        | "amount"
        | "currency"
        | "startDate"
        | "paidThrough"
        | "trialEndsOn"
        | "status"
        | "cancelAtPeriodEnd"
      > & {
        planId?: string;
        creditBalance?: number;
        canChangePlan?: boolean;
        features?: PlanFeature[];
      })
    | null;
  invoices: OwnerInvoice[];
  renewal: OwnerRenewalQuote | null;
}
export type OwnerInvoice = Pick<
  PlatformInvoice,
  | "id"
  | "number"
  | "subscriptionId"
  | "planName"
  | "interval"
  | "amount"
  | "creditApplied"
  | "planChange"
  | "currency"
  | "periodStart"
  | "periodEnd"
  | "dueOn"
  | "status"
  | "createdAt"
>;
export type OwnerRenewalQuote = Pick<
  PlatformInvoice,
  | "subscriptionId"
  | "periodIndex"
  | "periodStart"
  | "periodEnd"
  | "dueOn"
  | "amount"
  | "currency"
  | "creditApplied"
>;
export interface OwnerPlanChangeQuote {
  subscriptionId: string;
  planId: string;
  versionId: string;
  planName: string;
  interval: BillingInterval;
  price: number;
  credit: number;
  creditApplied: number;
  amount: number;
  currency: "bdt";
  quotedOn: string;
}
export interface PlatformActivity {
  id: string;
  action: string;
  targetId: string;
  createdAt: string;
  actor: { id: string; name: string };
  details: Record<string, unknown>;
}
export interface BillingFilters {
  page: number;
  limit: number;
  search?: string;
  tenantId?: string;
  status?: string;
}
export type BillingPage<T> = Paginated<T>;
