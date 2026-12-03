"use client";

import { FilterResults } from "@/components/features/filter-results";
import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { useState } from "react";
import Link from "next/link";
import { AdminFilterMenu, filterSelectionLabel, namedOptions } from "@/components/features/admin-filter-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useBookings } from "@/hooks/useBookings";
import { hasGroundChoice, useGrounds } from "@/hooks/useGrounds";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { slotPriceLabel } from "@/lib/slot-format";
import type { Booking } from "@/types/booking";
import { CalendarCheck, Search, AlertCircle, TrendingUp, List } from "lucide-react";
import { ConfirmDialog } from "@/components/features/bookings/confirm-dialog";
import { CancelDialog } from "@/components/features/bookings/cancel-dialog";
import { PendingBookingCard } from "@/components/features/bookings/pending-booking-card";
import { BookingsPagination } from "@/components/features/bookings/bookings-pagination";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { isAwaitingWalletVerification, timeAgo } from "@/components/features/bookings/booking-status-helpers";

const PAGE_SIZE = 20;
/** The stat cards read up to this many pending bookings (the API's page maximum). */
const STATS_LIMIT = 100;


export default function ConfirmedPage() {
  const [search, setSearch] = useState("");
  const [groundId, setGroundId] = useState("all");
  const [page, setPage] = useState(1);
  const [confirmTarget, setConfirmTarget] = useState<Booking | null>(null);
  const [declineTarget, setDeclineTarget] = useState<Booking | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const { data: grounds } = useGrounds();

  const { data, isLoading, isError, isFetching, refetch } = useBookings({
    status: "pending",
    search: debouncedSearch || undefined,
    groundId: groundId === "all" ? undefined : groundId,
    page,
    limit: PAGE_SIZE,
  });
  // Unfiltered pending bookings for the stat cards.
  const { data: all, isLoading: statsLoading } = useBookings({ status: "pending", limit: STATS_LIMIT });

  const pendingRows = all?.data ?? [];
  const awaiting = all?.total ?? 0;
  // bKash / Nagad payments being verified are counted apart: they aren't money owed.
  const toVerify = pendingRows.filter(isAwaitingWalletVerification).length;
  const dueAtStake = pendingRows.filter((b) => !isAwaitingWalletVerification(b)).reduce((s, b) => s + b.due, 0);
  const oldest = pendingRows.reduce<Booking | null>((min, b) => (!min || b.createdAt < min.createdAt ? b : min), null);
  const rows = data?.data ?? [];
  const isFiltered = debouncedSearch !== "" || groundId !== "all";

  return (
    <div className="space-y-6">
      <DashboardPageHeader title="Confirm Bookings" description="Review and approve pending booking requests.">
        <Button variant="outline" asChild>
          <Link href="/dashboard/bookings"><List /> All bookings</Link>
        </Button>
      </DashboardPageHeader>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard icon={AlertCircle} valueClassName="text-amber-600 dark:text-amber-400"
          value={statsLoading ? "—" : String(awaiting)} title={toVerify > 0 ? `Awaiting Review · ${toVerify} to verify` : "Awaiting Review"} loading={statsLoading} />
        <StatCard icon={TrendingUp} valueClassName="text-green-600 dark:text-green-400"
          value={statsLoading ? "—" : slotPriceLabel(dueAtStake)}
          title={awaiting > STATS_LIMIT ? `Amount Due (first ${STATS_LIMIT} requests)` : "Amount Due Across Requests"} loading={statsLoading} />
        <StatCard icon={CalendarCheck} valueClassName="text-blue-600 dark:text-blue-400" className="col-span-2 sm:col-span-1"
          value={statsLoading || !oldest ? "—" : timeAgo(oldest.createdAt)} title="Oldest Request" loading={statsLoading} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 md:w-72 md:flex-none">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search booking #, name or phone…" className="pl-8" value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {/* The ground is the only filter here: with one ground there is nothing to put in the menu. */}
        {hasGroundChoice(grounds) && (
          <AdminFilterMenu
            values={{ ground: groundId }}
            fields={[{ key: "ground", label: "Grounds", options: namedOptions(grounds) }]}
            onApply={({ ground }) => { setGroundId(ground); setPage(1); }}
          >
            <Select value={groundId} onValueChange={(v) => { setGroundId(v); setPage(1); }}>
              <SelectTrigger className="w-44"><SelectValue placeholder="All Grounds">{filterSelectionLabel(groundId)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Grounds</SelectItem>
                {grounds?.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {(search || groundId !== "all") && (
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => { setSearch(""); setGroundId("all"); setPage(1); }}>
                Clear filters
              </Button>
            )}
          </AdminFilterMenu>
        )}
      </div>

      <FilterResults updating={isFetching || search.trim() !== debouncedSearch}>
        {isLoading ? (
          <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />)}</div>
        ) : isError ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <AlertCircle className="mx-auto mb-2 h-8 w-8 text-destructive" />
            <p className="text-sm font-medium text-destructive">Failed to load bookings.</p>
            <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()} className="mt-3">Try again</Button>
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed p-12 text-center">
            <CalendarCheck className="mx-auto mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="text-lg font-semibold">{isFiltered ? "No results found" : "All caught up!"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {isFiltered ? "Try adjusting your search or filter criteria." : "There are no pending bookings to review right now."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((booking) => (
              <PendingBookingCard key={booking.id} booking={booking} onConfirm={setConfirmTarget} onDecline={setDeclineTarget} />
            ))}
            <BookingsPagination page={page} limit={PAGE_SIZE} total={data?.total ?? 0} onPageChange={setPage} noun="requests" />
          </div>
        )}
      </FilterResults>

      <ConfirmDialog booking={confirmTarget} open={confirmTarget !== null} onOpenChange={(v) => { if (!v) setConfirmTarget(null); }} />
      <CancelDialog mode="decline" booking={declineTarget} open={declineTarget !== null} onOpenChange={(v) => { if (!v) setDeclineTarget(null); }} />
    </div>
  );
}
