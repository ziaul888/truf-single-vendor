"use client";

import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  Clock,
  LayoutGrid,
  MapPin,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useDashboardStats, useDashboardAttention, useUpcomingBookings } from "@/hooks/useDashboard";
import { useMe } from "@/hooks/useMe";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { hasPlanFeature } from "@/lib/plan-features";
import { slotPriceLabel } from "@/lib/slot-format";
import type { Booking } from "@/types/booking";
import { StatCard } from "@/components/features/dashboard/stat-card";
import {
  WeeklyRevenueChart,
  BookingsByStatusChart,
} from "@/components/features/dashboard/dashboard-charts";
import { AttentionCards } from "@/components/features/dashboard/attention-cards";
import { NeedsOutcomeCard } from "@/components/features/dashboard/needs-outcome-card";
import { TodayGrounds } from "@/components/features/dashboard/today-grounds";
import { TodayMoney } from "@/components/features/dashboard/today-money";
import { RecentActivity } from "@/components/features/dashboard/recent-activity";
import { UpcomingList } from "@/components/features/dashboard/upcoming-list";
import { CollectPaymentDialog } from "@/components/features/bookings/collect-payment-dialog";

/** Phones only (desktop already has these as header buttons): the four most-used actions. */
const QUICK_ACTIONS = [
  { label: "New booking", href: "/dashboard/bookings/new", Icon: CalendarPlus },
  { label: "Calendar", href: "/dashboard/bookings/calendar", Icon: CalendarDays },
  { label: "Due payments", href: "/dashboard/bookings?due=overdue", Icon: Wallet },
  { label: "Slots", href: "/dashboard/slots", Icon: LayoutGrid },
] as const;

export default function DashboardPage() {
  const stats = useDashboardStats();
  const upcoming = useUpcomingBookings(5);
  const attention = useDashboardAttention();
  const { data: me } = useMe(useDashboardAudience());
  const features = me && "tenant" in me ? me.tenant.features : undefined;
  const showReports = hasPlanFeature(features, "reports");
  const [collecting, setCollecting] = useState<Booking | null>(null);
  const [showInsights, setShowInsights] = useState(false);
  const s = stats.data;
  // What counts as needing attention is decided here, once, the same way the
  // attention cards do: overdue, to confirm, due today, refunds, past bookings
  // without an outcome, plus the live starting-soon / in-checkout strip.
  const attentionData = attention.data;
  const hasAttention =
    attentionData != null &&
    (attentionData.overdue.count > 0 ||
      attentionData.toConfirm.count > 0 ||
      attentionData.dueToday.count > 0 ||
      (attentionData.refundDue?.count ?? 0) > 0 ||
      (attentionData.needsOutcome?.count ?? 0) > 0 ||
      attentionData.startingSoon.count > 0 ||
      attentionData.payingNow.count > 0);

  return (
    <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
      <DashboardPageHeader title="Dashboard" description="Your bookings and priorities for today.">
        <Button asChild>
          <Link href="/dashboard/bookings/new"><CalendarPlus /> New booking</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/bookings/calendar"><CalendarDays /> Calendar</Link>
        </Button>
      </DashboardPageHeader>

      {stats.isError && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
        >
          <p>Today&apos;s summary couldn&apos;t be loaded.</p>
          <Button
            variant="outline"
            size="sm"
            disabled={stats.isFetching}
            onClick={() => void stats.refetch()}
          >
            Try again
          </Button>
        </div>
      )}

      {/* Phones: "Sales today" is the full-width hero card on top, the other two
          stats sit side by side underneath. Desktop (sm+) keeps the 3-column row. */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          title="Total sales"
          value={s?.totalRevenue != null ? slotPriceLabel(s.totalRevenue) : "—"}
          icon={TrendingUp}
          note="All time · after refunds"
          loading={stats.isLoading}
        />
        <StatCard
          title="Bookings today"
          value={s ? String(s.todayBookings) : "—"}
          icon={CalendarDays}
          trend={s?.todayBookingsTrend}
          trendLabel="vs last week"
          loading={stats.isLoading}
        />
        <div className="order-first col-span-2 sm:order-none sm:col-span-1">
          <StatCard
            title="Sales today"
            value={s ? slotPriceLabel(s.todayRevenue) : "—"}
            icon={Wallet}
            trend={s?.todayRevenueTrend}
            trendLabel="vs last week"
            loading={stats.isLoading}
            hero
          />
        </div>
      </div>

      {/* Phones only: the four most-used actions as a scrollable row. Desktop
          already has New booking / Calendar as header buttons. */}
      <nav aria-label="Quick actions" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
        {QUICK_ACTIONS.map(({ label, href, Icon }) => (
          <Link
            key={href}
            href={href}
            className="bg-card text-card-foreground flex min-h-12 shrink-0 items-center gap-2 rounded-xl border px-4 text-sm font-semibold shadow-sm"
          >
            <Icon className="text-muted-foreground h-4 w-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      {/* While attention is loading (or failed), keep the section so its
          skeleton / error state shows. Once loaded and empty, render nothing. */}
      {(attentionData == null || hasAttention) && (
        <section aria-label="Needs attention" className="space-y-3">
          <AttentionCards showRefundList={hasPlanFeature(features, "refunds")} />
          <NeedsOutcomeCard />
        </section>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <Card id="upcoming" className="scroll-mt-6">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 p-4 sm:p-6">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="text-muted-foreground h-4 w-4" />
                Upcoming bookings
              </CardTitle>
              <CardDescription>Your next five bookings.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/bookings">
                View all
                <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
            {upcoming.isLoading ? (
              <div aria-label="Loading upcoming bookings" className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="bg-muted h-20 animate-pulse rounded-lg" />
                ))}
              </div>
            ) : upcoming.isError ? (
              <div role="alert" className="space-y-3 text-sm">
                <p className="text-muted-foreground">Upcoming bookings couldn&apos;t be loaded.</p>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={upcoming.isFetching}
                  onClick={() => void upcoming.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : !upcoming.data?.length ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center">
                <CalendarDays className="text-muted-foreground mb-1 h-7 w-7" />
                <p className="text-sm font-medium">No upcoming bookings</p>
                <p className="text-muted-foreground text-sm">New bookings will appear here.</p>
                <Button variant="outline" size="sm" asChild className="mt-2">
                  <Link href="/dashboard/bookings/new">
                    <CalendarPlus />
                    Create booking
                  </Link>
                </Button>
              </div>
            ) : (
              <UpcomingList bookings={upcoming.data} onCollect={setCollecting} />
            )}
          </CardContent>
        </Card>
        <TodayGrounds />
      </div>

      <Collapsible
        open={showInsights}
        onOpenChange={setShowInsights}
        className="bg-card text-card-foreground rounded-lg border shadow-sm"
      >
        <CollapsibleTrigger className="group hover:bg-muted/50 focus-visible:ring-ring flex min-h-20 w-full items-center gap-3 rounded-lg p-4 text-left focus-visible:ring-2 focus-visible:outline-none sm:p-5">
          <span className="bg-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
            <BarChart3 className="text-muted-foreground h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Insights &amp; activity</span>
            <span className="text-muted-foreground mt-0.5 block text-xs sm:text-sm">
              {showReports
                ? "Payment breakdown, weekly trends, and recent changes."
                : "Customer totals, active grounds, and recent changes."}
            </span>
          </span>
          <ChevronDown className="text-muted-foreground h-5 w-5 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="space-y-4 border-t p-3 sm:p-5">
            <div className="grid grid-cols-2 gap-3">
              <StatCard
                title="Total customers"
                value={s ? String(s.totalCustomers) : "—"}
                icon={Users}
                loading={stats.isLoading}
              />
              <StatCard
                title="Active grounds"
                value={s ? String(s.activeGrounds) : "—"}
                icon={MapPin}
                loading={stats.isLoading}
              />
            </div>
            <div className="grid items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
              {showReports && (
                <>
                  <TodayMoney />
                  <WeeklyRevenueChart />
                  <BookingsByStatusChart />
                </>
              )}
              <RecentActivity />
            </div>
            {showReports && (
              <Button variant="outline" asChild className="w-full sm:w-auto">
                <Link href="/dashboard/reports">
                  Open reports
                  <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {collecting && (
        <CollectPaymentDialog
          booking={collecting}
          open
          onOpenChange={(open) => {
            if (!open) setCollecting(null);
          }}
        />
      )}
    </div>
  );
}
