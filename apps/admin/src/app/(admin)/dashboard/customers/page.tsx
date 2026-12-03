"use client";

import type { FilterValue } from "@/lib/filter-values";

import { FilterResults } from "@/components/features/filter-results";
import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdminFilterMenu, filterSelectionLabel } from "@/components/features/admin-filter-menu";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCustomers, type CustomerFilters } from "@/hooks/useCustomers";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { Customer, CustomerSort, CustomerStats, CustomerTag } from "@/types/booking";
import { UserPlus, Download, Search } from "lucide-react";
import { fromMinorUnits } from "@/lib/ground-format";
import { AddCustomerDrawer } from "@/components/features/customers/add-customer-drawer";
import { CustomersPagination } from "@/components/features/customers/customers-pagination";
import { CustomersTable, SORT_COLUMNS } from "@/components/features/customers/customers-table";
import { StatCard } from "@/components/features/dashboard/stat-card";
import { downloadCsv, formatTaka, TAG_FILTER_OPTIONS, TAG_LABEL } from "@/components/features/customers/customer-display";

const PAGE_SIZE = 10;

function exportCSV(rows: Customer[]) {
  downloadCsv(
    "customers.csv",
    ["Name", "Phone", "Email", "Customer since", "Bookings", "Total spent", "Last booking", "Due amount", "Tag"],
    rows.map((c) => [
      c.name, c.phone, c.email ?? "", c.createdAt.slice(0, 10), c.bookings, fromMinorUnits(c.totalSpent),
      c.lastBooking ?? "", fromMinorUnits(c.dueAmount), TAG_LABEL[c.tag],
    ]),
  );
}

function StatCards({ stats, isLoading }: { stats: CustomerStats | undefined; isLoading: boolean }) {
  const cards = [
    { label: "Total customers",   value: stats?.total ?? "—",                                color: "text-foreground" },
    { label: "New this month",    value: stats?.newThisMonth ?? "—",                         color: "text-green-600 dark:text-green-400" },
    { label: "With due payments", value: stats?.withDuePayments ?? "—",                      color: "text-orange-500" },
    { label: "Total due amount",  value: stats ? formatTaka(stats.totalDueAmount) : "—",     color: "text-amber-500" },
    { label: "Total sales",     value: stats ? formatTaka(stats.totalRevenue, true) : "—", color: "text-blue-600 dark:text-blue-400" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map(({ label, value, color }) => (
        <StatCard key={label} title={label} value={String(value)} valueClassName={color} loading={isLoading} />
      ))}
    </div>
  );
}

// useSearchParams needs a Suspense boundary on a client page.
export default function CustomersPage() {
  return <Suspense><CustomersView /></Suspense>;
}

function CustomersView() {
  const router = useRouter();
  // ?add=1 (the dashboard's "Add Customer" quick action) opens the add drawer straight away.
  const openOnLoad = useSearchParams().get("add") === "1";
  const [search,     setSearch]     = useState("");
  const [tagF,       setTagF]       = useState<FilterValue<CustomerTag> | "all">("all");
  const [payF,       setPayF]       = useState("all");
  const [sort,       setSort]       = useState<CustomerSort>("lastBooking");
  const [page,       setPage]       = useState(1);
  const [drawerOpen, setDrawerOpen] = useState(openOnLoad);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const filters: CustomerFilters = {
    search: debouncedSearch || undefined,
    tag: tagF === "all" ? undefined : tagF,
    hasDue: payF === "has-due" ? true : payF === "paid" ? false : undefined,
    sort,
    page,
    limit: PAGE_SIZE,
  };
  const { data, isLoading, isError, isFetching, refetch } = useCustomers(filters);
  const customers = data?.data ?? [];
  const updating = isFetching || search.trim() !== debouncedSearch;

  const update = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const hasFilters = search || tagF !== "all" || payF !== "all";

  return (
    <div className="space-y-5">
      <DashboardPageHeader title="Customers" description="Manage customer records and booking history.">
        <Button variant="outline" onClick={() => exportCSV(customers)} disabled={updating || customers.length === 0}
          title="Exports the customers on this page">
          <Download /> Export CSV
        </Button>
        <Button onClick={() => setDrawerOpen(true)}><UserPlus /> Add customer</Button>
      </DashboardPageHeader>

      <StatCards stats={data?.stats} isLoading={isLoading} />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input placeholder="Search by name, phone or email…" value={search}
            onChange={(e) => update(setSearch)(e.target.value)} className="pl-9 h-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AdminFilterMenu
            values={{ tag: tagF, payment: payF, sort }}
            fields={[
              { key: "tag", label: "Customer tags", options: TAG_FILTER_OPTIONS },
              { key: "payment", label: "Payments", options: [{ value: "has-due", label: "Has due" }, { value: "paid", label: "Fully paid" }] },
              { key: "sort", label: "Sort by", options: SORT_COLUMNS.map(({ field, label }) => ({ value: field, label })), single: true, defaultValue: "lastBooking" },
            ]}
            onApply={(values) => {
              setTagF(values.tag as typeof tagF);
              setPayF(values.payment);
              setSort(values.sort as CustomerSort);
              setPage(1);
            }}
          >
            <Select value={tagF} onValueChange={(v) => update(setTagF)(v as CustomerTag | "all")}>
              <SelectTrigger className="h-9 w-44"><SelectValue>{filterSelectionLabel(tagF)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All customers</SelectItem>
                {TAG_FILTER_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={payF} onValueChange={update(setPayF)}>
              <SelectTrigger className="h-9 w-36"><SelectValue>{filterSelectionLabel(payF)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All payments</SelectItem>
                <SelectItem value="has-due">Has due</SelectItem>
                <SelectItem value="paid">Fully paid</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => update(setSort)(v as CustomerSort)}>
              <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Sort by…" /></SelectTrigger>
              <SelectContent>
                {SORT_COLUMNS.map(({ field, label }) => <SelectItem key={field} value={field}>Sort: {label}</SelectItem>)}
              </SelectContent>
            </Select>
            {hasFilters && (
              <Button variant="ghost" size="sm" className="h-9 text-muted-foreground"
                onClick={() => { setSearch(""); setTagF("all"); setPayF("all"); setPage(1); }}>Clear</Button>
            )}
          </AdminFilterMenu>
        </div>
      </div>

      <FilterResults updating={updating}>
        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="space-y-px p-4">{[...Array(7)].map((_, i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />)}</div>
          ) : isError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm"
            >
              <p className="text-destructive">Failed to load customers.</p>
              <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>Try again</Button>
            </div>
          ) : (
            <>
              <CustomersTable customers={customers} sort={sort} onSort={update(setSort)} onAdd={() => setDrawerOpen(true)} />
              <CustomersPagination page={data?.page ?? page} limit={data?.limit ?? PAGE_SIZE} total={data?.total ?? 0}
                onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
            </>
          )}
        </Card>
      </FilterResults>

      <AddCustomerDrawer
        open={drawerOpen}
        onOpenChange={(v) => {
          setDrawerOpen(v);
          if (!v && openOnLoad) router.replace("/dashboard/customers");
        }}
      />
    </div>
  );
}
