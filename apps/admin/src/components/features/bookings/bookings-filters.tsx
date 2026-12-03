"use client";

import type { FilterValue } from "@/lib/filter-values";

import { AdminFilterMenu, filterSelectionLabel, filterOptions, namedOptions } from "@/components/features/admin-filter-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { hasGroundChoice, useGrounds } from "@/hooks/useGrounds";
import { DUE_FILTERS, type DueFilter } from "@/hooks/useBookings";
import { BOOKING_STATUSES, PAYMENT_STATUSES, type BookingStatus, type PaymentStatus } from "@/types/booking";
import { FilterX, Search } from "lucide-react";
import { BOOKING_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "./booking-status-helpers";

export interface BookingListFilters {
  search: string;
  status: FilterValue<BookingStatus> | "all";
  paymentStatus: FilterValue<PaymentStatus> | "all";
  groundId: string;
  due: FilterValue<DueFilter> | "all";
  /** Cancelled bookings with a bKash / Nagad refund still to pay back by hand. */
  refundDue: boolean;
}

export const EMPTY_BOOKING_FILTERS: BookingListFilters = { search: "", status: "all", paymentStatus: "all", groundId: "all", due: "all", refundDue: false };

export const DUE_LABEL: Record<DueFilter, string> = { any: "Money due", overdue: "Overdue", today: "Due today" };

interface BookingsFiltersProps {
  value: BookingListFilters;
  onChange: (next: BookingListFilters) => void;
}

export function BookingsFilters({ value, onChange }: BookingsFiltersProps) {
  const { data: grounds } = useGrounds();
  const set = (patch: Partial<BookingListFilters>) => onChange({ ...value, ...patch });
  const isFiltered = value.search !== "" || value.status !== "all" || value.paymentStatus !== "all" || value.groundId !== "all" || value.due !== "all" || value.refundDue;

  return (
    <div className="flex items-center gap-2 md:flex-col md:items-stretch md:gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative min-w-0 flex-1 md:w-full md:flex-none lg:w-80">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search booking #, name or phone…" className="pl-8"
          value={value.search} onChange={(e) => set({ search: e.target.value })} />
      </div>
      <div className="md:grid md:grid-cols-4 md:gap-2 lg:flex lg:flex-wrap lg:gap-1">
        <AdminFilterMenu
          values={{ status: value.status, paymentStatus: value.paymentStatus, groundId: value.groundId, due: value.due, refund: value.refundDue ? "yes" : "all" }}
          fields={[
            { key: "status", label: "Booking status", options: filterOptions(BOOKING_STATUSES, BOOKING_STATUS_LABEL) },
            { key: "paymentStatus", label: "Payment status", options: filterOptions(PAYMENT_STATUSES, PAYMENT_STATUS_LABEL) },
            ...(hasGroundChoice(grounds) ? [{ key: "groundId" as const, label: "Grounds", options: namedOptions(grounds) }] : []),
            { key: "due", label: "Balance", options: filterOptions(DUE_FILTERS, DUE_LABEL) },
            { key: "refund", label: "Refund", options: [{ value: "yes", label: "Refund due" }] },
          ]}
          onApply={({ status, paymentStatus, groundId, due, refund }) => onChange({
            ...value,
            status: status as BookingListFilters["status"],
            paymentStatus: paymentStatus as BookingListFilters["paymentStatus"],
            groundId,
            due: due as BookingListFilters["due"],
            refundDue: refund === "yes",
          })}
        >
          <Select value={value.status} onValueChange={(v) => set({ status: v as BookingListFilters["status"] })}>
            <SelectTrigger className="w-full lg:w-36"><SelectValue placeholder="Status">{filterSelectionLabel(value.status)}</SelectValue></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {BOOKING_STATUSES.map((s) => <SelectItem key={s} value={s}>{BOOKING_STATUS_LABEL[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={value.paymentStatus} onValueChange={(v) => set({ paymentStatus: v as BookingListFilters["paymentStatus"] })}>
            <SelectTrigger className="w-full lg:w-36"><SelectValue placeholder="Payment">{filterSelectionLabel(value.paymentStatus)}</SelectValue></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Payments</SelectItem>
              {PAYMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          {hasGroundChoice(grounds) && (
            <Select value={value.groundId} onValueChange={(v) => set({ groundId: v })}>
              <SelectTrigger className="w-full lg:w-40"><SelectValue placeholder="Ground">{filterSelectionLabel(value.groundId)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Grounds</SelectItem>
                {grounds?.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Select value={value.due} onValueChange={(v) => set({ due: v as BookingListFilters["due"] })}>
            <SelectTrigger className="w-full lg:w-36"><SelectValue placeholder="Due">{filterSelectionLabel(value.due)}</SelectValue></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any balance</SelectItem>
              {DUE_FILTERS.map((d) => <SelectItem key={d} value={d}>{DUE_LABEL[d]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button type="button" variant={value.refundDue ? "default" : "outline"} aria-pressed={value.refundDue}
            onClick={() => set({ refundDue: !value.refundDue })} className="w-full lg:w-auto">
            Refund due
          </Button>
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={() => onChange(EMPTY_BOOKING_FILTERS)}
              className="gap-1.5 text-muted-foreground md:col-span-4 lg:col-span-1">
              <FilterX className="h-4 w-4" />Clear
            </Button>
          )}
        </AdminFilterMenu>
      </div>
    </div>
  );
}
