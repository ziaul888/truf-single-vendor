"use client";

import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { FilterResults } from "@/components/features/filter-results";
import { AdminFilterMenu, filterSelectionLabel, filterOptions } from "@/components/features/admin-filter-menu";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { GroundCard } from "@/components/features/grounds/ground-card";
import { GroundTable } from "@/components/features/grounds/ground-table";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { useGrounds, useToggleGroundStatus, type Ground } from "@/hooks/useGrounds";
import { useMe } from "@/hooks/useMe";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { useDashboardStats } from "@/hooks/useDashboard";
import { toApiFailure } from "@/lib/api-error";
import { ConfirmDialog } from "@/components/features/confirm-dialog";
import { SPORTS } from "@/types/ground";
import {
  MapPin, CheckCircle2, XCircle, CalendarDays, PlusCircle,
  Search, LayoutGrid, List, AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { matchesFilter } from "@/lib/filter-values";
import { cn } from "@/lib/utils";

const SKELETON_WIDTHS = ["w-32", "w-20", "w-48", "w-40"] as const;

export default function GroundsPage() {
  const { data: grounds, isLoading, isError, isFetching, refetch } = useGrounds();
  const { data: stats } = useDashboardStats();
  const bookedToday = stats?.bookingsTodayByGround.reduce((sum, b) => sum + b.bookings, 0);
  const toggle = useToggleGroundStatus();
  const { data: me } = useMe(useDashboardAudience());
  const canEdit = me?.role === "admin" || me?.role === "owner";

  const [search,      setSearch]      = useState("");
  const [typeFilter,  setTypeFilter]  = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view,        setView]        = useState<"grid" | "table">("grid");

  const filters = useMemo(() => ({ search, typeFilter, statusFilter }), [search, typeFilter, statusFilter]);
  const appliedFilters = useDeferredValue(filters);
  const filtered = useMemo(() => {
    const { search, typeFilter, statusFilter } = appliedFilters;
    const q = search.toLowerCase();
    return (grounds ?? []).filter((g) => {
      const matchSearch = !search || g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q);
      const matchType   = matchesFilter(typeFilter, g.sport);
      const matchStatus = matchesFilter(statusFilter, g.isActive ? "active" : "inactive");
      return matchSearch && matchType && matchStatus;
    });
  }, [grounds, appliedFilters]);

  const total    = grounds?.length ?? 0;
  const active   = grounds?.filter((g) => g.isActive).length ?? 0;
  const inactive = total - active;

  const activeFilters =
    (search ? 1 : 0) + (typeFilter !== "all" ? 1 : 0) + (statusFilter !== "all" ? 1 : 0);
  const hasFilters = activeFilters > 0;
  const clearFilters = () => { setSearch(""); setTypeFilter("all"); setStatusFilter("all"); };

  const [deactivating, setDeactivating] = useState<Ground | null>(null);

  // Deactivating hides a ground from the portal, so it asks first; activating doesn't.
  function handleToggle(ground: Ground) {
    if (ground.isActive) setDeactivating(ground);
    else setActive(ground);
  }

  function setActive(ground: Ground) {
    const next = !ground.isActive;
    toggle.mutate(
      { id: ground.id, isActive: next },
      {
        onSuccess: () => toast.success(`${ground.name} ${next ? "activated" : "deactivated"}`),
        onError:   (err) => toast.error(toApiFailure(err).error),
      }
    );
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader title="Grounds" description="Manage your grounds, hours and pricing.">
        {canEdit && (
          <Button asChild>
            <Link href="/dashboard/grounds/new"><PlusCircle /> Add ground</Link>
          </Button>
        )}
      </DashboardPageHeader>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={MapPin}        title="Total Grounds"   value={isLoading ? "—" : String(total)}        valueClassName="text-primary"              loading={isLoading} />
        <StatCard icon={CheckCircle2}  title="Active"          value={isLoading ? "—" : String(active)}       valueClassName="text-green-600 dark:text-green-400"  loading={isLoading} />
        <StatCard icon={XCircle}       title="Inactive"        value={isLoading ? "—" : String(inactive)}     valueClassName="text-destructive"          loading={isLoading} />
        <StatCard icon={CalendarDays}  title="Booked Today"    value={bookedToday == null ? "—" : String(bookedToday)}  valueClassName="text-blue-600 dark:text-blue-400"    loading={isLoading} />
      </div>

      {/* Filters + view toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3">
        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
          <div className="relative min-w-0 flex-1 md:w-64 md:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name or ID…"
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <AdminFilterMenu
            values={{ sport: typeFilter, status: statusFilter }}
            fields={[
              { key: "sport", label: "Sports", options: filterOptions(SPORTS) },
              { key: "status", label: "Status", options: filterOptions(["active", "inactive"]) },
            ]}
            onApply={({ sport, status }) => { setTypeFilter(sport); setStatusFilter(status); }}
          >
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Sport type">{filterSelectionLabel(typeFilter)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sports</SelectItem>
                {SPORTS.map((t) => (
                  <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32"><SelectValue placeholder="Status">{filterSelectionLabel(statusFilter)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-muted-foreground hover:text-foreground"
                onClick={clearFilters}
              >
                Clear
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-[10px] font-semibold text-foreground">
                  {activeFilters}
                </span>
              </Button>
            )}
          </AdminFilterMenu>
        </div>

        {/* View toggle */}
        <div className="flex gap-0.5 rounded-lg border bg-muted/40 p-0.5">
          {(["grid", "table"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              aria-label={`${v} view`}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors",
                view === v
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v === "grid" ? <LayoutGrid className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <FilterResults updating={isFetching || filters !== appliedFilters} className="space-y-6">
        {isLoading ? (
          view === "grid" ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="overflow-hidden p-0">
                  <div className="h-44 animate-pulse bg-muted" />
                  <CardContent className="space-y-3 p-4">
                    {SKELETON_WIDTHS.map((w, j) => (
                      <div key={j} className={cn("h-4 animate-pulse rounded bg-muted", w)} />
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          )
        ) : isError ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-10 text-center">
            <AlertCircle className="mx-auto mb-3 h-10 w-10 text-destructive" />
            <p className="font-semibold text-destructive">Failed to load grounds</p>
            <p className="mt-1 text-sm text-muted-foreground">Please refresh the page or try again later.</p>
            <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()} className="mt-4">Try again</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed bg-muted/20 p-12 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <MapPin className="h-7 w-7 text-muted-foreground/60" />
            </div>
            <p className="text-lg font-semibold">No grounds found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasFilters ? "Try adjusting or clearing your filters." : "Get started by adding your first ground."}
            </p>
            <div className="mt-4">
              {hasFilters ? (
                <Button variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>
              ) : canEdit ? (
                <Button size="sm" className="gap-2" asChild>
                  <Link href="/dashboard/grounds/new"><PlusCircle className="h-4 w-4" />Add Ground</Link>
                </Button>
              ) : null}
            </div>
          </div>
        ) : view === "grid" ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((g) => (
              <GroundCard key={g.id} ground={g} onToggleStatus={handleToggle} isPending={toggle.isPending} canEdit={canEdit} />
            ))}
          </div>
        ) : (
          <GroundTable grounds={filtered} onToggleStatus={handleToggle} isPending={toggle.isPending} canEdit={canEdit} />
        )}

        {!isLoading && !isError && filtered.length > 0 && (
          <div className="flex justify-center">
            <span className="rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground tabular-nums">
              Showing <span className="font-semibold text-foreground">{filtered.length}</span> of {total} grounds
            </span>
          </div>
        )}
      </FilterResults>

      <ConfirmDialog
        open={!!deactivating}
        title={`Deactivate ${deactivating?.name ?? "ground"}?`}
        description="It disappears from the portal and can't be booked. It stays in the dashboard and past bookings, and you can activate it again."
        confirmLabel="Deactivate"
        onCancel={() => setDeactivating(null)}
        onConfirm={() => { if (deactivating) setActive(deactivating); setDeactivating(null); }}
      />
    </div>
  );
}
