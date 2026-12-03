"use client";

import { FilterResults } from "@/components/features/filter-results";
import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useReactTable, getCoreRowModel, flexRender } from "@tanstack/react-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DUE_FILTERS, useBookings, type DueFilter } from "@/hooks/useBookings";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { Booking } from "@/types/booking";
import { CalendarDays, XCircle, CheckCircle, Plus, LayoutGrid, Flag, UserX } from "lucide-react";
import { CancelDialog } from "@/components/features/bookings/cancel-dialog";
import { NoShowDialog, noShowTargetOf } from "@/components/features/bookings/no-show-dialog";
import { getBookingColumns } from "@/components/features/bookings/bookings-table-columns";
import { BookingListCards } from "@/components/features/bookings/booking-list-cards";
import { BookingsPagination } from "@/components/features/bookings/bookings-pagination";
import {
  BookingsFilters, EMPTY_BOOKING_FILTERS, type BookingListFilters,
} from "@/components/features/bookings/bookings-filters";

const PAGE_SIZE = 20;

// useSearchParams needs a Suspense boundary on a client page.
export default function BookingsPage() {
  return <Suspense><BookingsView /></Suspense>;
}

/** ?due=overdue|today|any and ?refundDue=true from the dashboard's attention cards. */
const dueFromUrl = (v: string | null): DueFilter | "all" =>
  DUE_FILTERS.includes(v as DueFilter) ? (v as DueFilter) : "all";

function BookingsView() {
  const params = useSearchParams();
  const initialDue = dueFromUrl(params.get("due"));
  const [filters, setFilters] = useState<BookingListFilters>({ ...EMPTY_BOOKING_FILTERS, due: initialDue, refundDue: params.get("refundDue") === "true" });
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [noShowTarget, setNoShowTarget] = useState<Booking | null>(null);
  const search = useDebouncedValue(filters.search.trim(), 300);

  const { data, isLoading, isError, isFetching, refetch } = useBookings({
    search: search || undefined,
    status: filters.status === "all" ? undefined : filters.status,
    paymentStatus: filters.paymentStatus === "all" ? undefined : filters.paymentStatus,
    groundId: filters.groundId === "all" ? undefined : filters.groundId,
    due: filters.due === "all" ? undefined : filters.due,
    refundDue: filters.refundDue || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const columns = getBookingColumns(setCancelTarget, setNoShowTarget);
  const table = useReactTable({ data: data?.data ?? [], columns, getCoreRowModel: getCoreRowModel() });
  const counts = data?.counts;

  function changeFilters(next: BookingListFilters) {
    setFilters(next);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <DashboardPageHeader title="Bookings" description="Manage all ground bookings.">
        <Button variant="outline" asChild>
          <Link href="/dashboard/bookings/calendar"><LayoutGrid /> Calendar</Link>
        </Button>
        <Button asChild>
          <Link href="/dashboard/bookings/new"><Plus /> Add booking</Link>
        </Button>
      </DashboardPageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {[
          { label: "Confirmed", count: counts?.confirmed, icon: CheckCircle, color: "text-green-600" },
          { label: "Pending",   count: counts?.pending,   icon: CalendarDays, color: "text-yellow-600" },
          { label: "Completed", count: counts?.completed, icon: Flag,         color: "text-blue-600" },
          { label: "Cancelled", count: counts?.cancelled, icon: XCircle,      color: "text-red-500" },
          { label: "No-show",   count: counts?.no_show,   icon: UserX,        color: "text-orange-600" },
        ].map(({ label, count, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-3 p-3 sm:gap-4 sm:p-6">
              <Icon className={`h-6 w-6 shrink-0 sm:h-8 sm:w-8 ${color}`} />
              <div>
                <div className="text-xl font-bold sm:text-2xl">{count ?? "—"}</div>
                <div className="text-sm text-muted-foreground">{label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <CardTitle>All Bookings</CardTitle>
          <BookingsFilters value={filters} onChange={changeFilters} />
        </CardHeader>
        <FilterResults updating={isFetching || filters.search.trim() !== search}>
          <CardContent className="space-y-4 px-4 sm:px-6">
            {isLoading ? (
              <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-12 animate-pulse rounded bg-muted" />)}</div>
            ) : isError ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
              >
                <p>Failed to load bookings.</p>
                <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>Try again</Button>
              </div>
            ) : (
              <>
                <div className="md:hidden">
                  <BookingListCards bookings={data?.data ?? []} />
                </div>
                <div className="scrollbar-thin hidden overflow-x-auto md:block">
                  <Table className="min-w-[960px]">
                    <TableHeader>
                      {table.getHeaderGroups().map((hg) => (
                        <TableRow key={hg.id}>
                          {hg.headers.map((header) => (
                            <TableHead key={header.id} className="whitespace-nowrap">{flexRender(header.column.columnDef.header, header.getContext())}</TableHead>
                          ))}
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                      {table.getRowModel().rows.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={columns.length} className="py-12 text-center">
                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                              <CalendarDays className="h-8 w-8 opacity-30" />
                              <p className="text-sm">No bookings found.</p>
                              <Button variant="outline" size="sm" asChild className="mt-1">
                                <Link href="/dashboard/bookings/new"><Plus /> Add booking</Link>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        table.getRowModel().rows.map((row) => (
                          <TableRow key={row.id}>
                            {row.getVisibleCells().map((cell) => (
                              <TableCell key={cell.id} className="whitespace-nowrap">{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                            ))}
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
                <BookingsPagination page={page} limit={PAGE_SIZE} total={data?.total ?? 0} onPageChange={setPage} />
              </>
            )}
          </CardContent>
        </FilterResults>
      </Card>

      <CancelDialog booking={cancelTarget} open={cancelTarget !== null} onOpenChange={(v) => { if (!v) setCancelTarget(null); }} />
      <NoShowDialog booking={noShowTarget && noShowTargetOf(noShowTarget)} open={noShowTarget !== null}
        onOpenChange={(v) => { if (!v) setNoShowTarget(null); }} />
    </div>
  );
}
