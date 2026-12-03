"use client";

import type { FilterValue } from "@/lib/filter-values";

import { FilterResults } from "@/components/features/filter-results";
import { useState } from "react";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { useSlots, type Slot } from "@/hooks/useSlots";
import { hasGroundChoice, useGrounds } from "@/hooks/useGrounds";
import { AdminFilterMenu, filterSelectionLabel, filterOptions, namedOptions } from "@/components/features/admin-filter-menu";
import { Card } from "@/components/ui/card";
import { PaginationControls } from "@/components/features/pagination-controls";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { durationLabel, formatSlotDate, slotPriceLabel, slotTimeLabel, venueToday } from "@/lib/slot-format";
import { SLOT_STATUSES, type SlotStatus } from "@/types/slot";
import { Checkbox } from "@/components/ui/checkbox";
import { SlotPrice } from "@/components/slot-price";
import { SlotDiscountDialog, canDiscountSlot } from "./slot-discount-dialog";
import { SlotBulkBar } from "./slot-bulk-bar";
import { SlotHistorySheet } from "./slot-history-sheet";
import { SlotRowActions } from "./slot-row-actions";
import { BlockBookedSlotDialog } from "./block-booked-slot-dialog";
import { SettingsLoadError } from "@/components/features/settings/settings-load-state";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { useMe } from "@/hooks/useMe";
import { SlotCardList, SlotCustomer, SlotStatusPill, isSelectable } from "./slot-card-list";
import { StatCard } from "@/components/features/dashboard/stat-card";

const PAGE_SIZE = 10;
const STATUSES = [...SLOT_STATUSES, "past"] as const;
type StatusFilter = FilterValue<SlotStatus | "past"> | "all";

export function SlotListSection({ readOnly = false }: { readOnly?: boolean }) {
  const audience = useDashboardAudience();
  const { data: me, isPending: isUserPending } = useMe(audience);
  const today = venueToday(0, me && "tenant" in me ? me.tenant.timezone : undefined);
  const [groundId, setGroundId] = useState("all");
  const [chosenDate, setChosenDate] = useState<string>();
  const date = chosenDate ?? today;
  const [status,   setStatus]   = useState<StatusFilter>("all");
  const [page,     setPage]     = useState(1);
  // Ticked slot ids on this page; cleared whenever the filters or page change.
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [historyOf, setHistoryOf] = useState<Slot | null>(null);
  const [discountSlots, setDiscountSlots] = useState<Slot[]>([]);
  const editDiscount = !readOnly && (me?.role === "owner" || me?.role === "admin") ? setDiscountSlots : undefined;
  const [blockingBooked, setBlockingBooked] = useState<Slot | null>(null);

  const { data: grounds } = useGrounds();
  const enabled = audience === "staff" || !isUserPending;
  const singleStatus = STATUSES.find((option) => option === status);
  const { data, isPending, isFetching, isPlaceholderData, isError, refetch } = useSlots(
    {
      groundId,
      date,
      status: singleStatus === "past" ? "available" : singleStatus,
      schedule: singleStatus === "past" ? "started" : singleStatus === "available" ? "upcoming" : undefined,
      states: !singleStatus && status !== "all" ? status : undefined,
      page,
      limit: PAGE_SIZE,
    },
    { enabled, live: date === today },
  );
  const loading = isPending || isPlaceholderData;
  const stats      = data?.stats;
  const slotRows   = data?.data ?? [];
  const total      = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const groundName = groundId === "all" ? "All grounds" : grounds?.filter((g) => groundId.split(",").includes(g.id)).map((ground) => ground.name).join(", ") ?? "";

  // Only free and blocked slots can be acted on in bulk.
  const selectable = readOnly || loading ? [] : slotRows.filter(isSelectable);
  const selectedSlots = selectable.filter((s) => selected.has(s.id));
  const allSelected = selectable.length > 0 && selectable.every((s) => selected.has(s.id));
  const clearSelection = () => setSelected(new Set());
  const toggleAll = (on: boolean) => setSelected(on ? new Set(selectable.map((s) => s.id)) : new Set());

  function toggleOne(id: string, on: boolean) {
    setSelected((cur) => {
      const next = new Set(cur);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
  }

  // A slot change can remove the last result from this page while the list is open.
  if (data && !isPlaceholderData && page > totalPages) {
    setPage(totalPages);
    clearSelection();
  }

  return (
    <div className="space-y-4">
      {/* Stats — for the chosen ground and date, regardless of the status filter */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
        {[
          { label: "Total slots",  value: stats?.total     ?? "—", color: "text-foreground" },
          { label: "Available",    value: stats?.available ?? "—", color: "text-blue-600 dark:text-blue-400" },
          { label: "Held",         value: stats?.held      ?? "—", color: "text-amber-600 dark:text-amber-400" },
          { label: "Booked",       value: stats?.booked    ?? "—", color: "text-green-600 dark:text-green-400" },
          { label: "Blocked",      value: stats?.blocked   ?? "—", color: "text-zinc-500" },
          { label: "Past",         value: stats?.past      ?? "—", color: "text-muted-foreground" },
        ].map(({ label, value, color }) => (
          <StatCard key={label} title={label} value={String(value)} valueClassName={color} loading={loading} />
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 md:grid md:grid-cols-3">
        {/* Stays outside the menu on phones: it decides which day the list shows */}
        <Input
          type="date"
          aria-label="Slot date"
          value={date}
          onChange={(e) => { if (e.target.value) { setChosenDate(e.target.value); setPage(1); clearSelection(); } }}
          className="min-w-0 flex-1 md:order-2"
        />

        <AdminFilterMenu
          values={{ groundId, status }}
          fields={[
            ...(hasGroundChoice(grounds) ? [{ key: "groundId" as const, label: "Grounds", options: namedOptions(grounds) }] : []),
            { key: "status", label: "Slot status", options: filterOptions(STATUSES) },
          ]}
          onApply={(values) => {
            setGroundId(values.groundId);
            setStatus(values.status as StatusFilter);
            setPage(1);
            clearSelection();
          }}
        >
          {hasGroundChoice(grounds) && (
            <Select value={groundId} onValueChange={(v) => { setGroundId(v); setPage(1); clearSelection(); }}>
              <SelectTrigger aria-label="Filter by ground" className="md:order-1"><SelectValue>{filterSelectionLabel(groundId)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grounds</SelectItem>
                {grounds?.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}

          <Select value={status} onValueChange={(v) => { setStatus(v as StatusFilter); setPage(1); clearSelection(); }}>
            <SelectTrigger aria-label="Filter by status" className="md:order-3"><SelectValue>{filterSelectionLabel(status)}</SelectValue></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </AdminFilterMenu>
      </div>

      {selectedSlots.length > 0 && <SlotBulkBar selected={selectedSlots} onDone={clearSelection} onDiscount={editDiscount} />}

      {/* Table */}
      <FilterResults updating={isFetching && loading}>
        <Card className="overflow-hidden">
          {isError ? (
            <SettingsLoadError what="slots" onRetry={() => refetch()} />
          ) : loading ? (
            <div aria-hidden className="space-y-px p-4">{Array.from({ length: PAGE_SIZE }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />)}</div>
          ) : (
            <>
              <div className="md:hidden">
                {selectable.length > 0 && (
                  <label className="flex cursor-pointer items-center gap-3 border-b bg-muted/30 px-4 py-2.5 text-sm text-muted-foreground">
                    <Checkbox checked={allSelected} onCheckedChange={(v) => toggleAll(v === true)} />
                    Select all on this page
                  </label>
                )}
                <SlotCardList slots={slotRows} selected={selected} showGround={hasGroundChoice(grounds)} onToggle={toggleOne}
                  onHistory={setHistoryOf} onBlockBooked={setBlockingBooked} onDiscount={editDiscount} readOnly={readOnly} />
              </div>
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    {!readOnly && <TableHead className="w-10">
                      <Checkbox
                        aria-label="Select all slots on this page"
                        checked={allSelected}
                        disabled={selectable.length === 0}
                        onCheckedChange={(v) => toggleAll(v === true)}
                      />
                    </TableHead>}
                    <TableHead>Slot time</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Ground</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Booking ID</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    {!readOnly && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {slotRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={readOnly ? 7 : 9} className="py-12 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                          <SearchX className="h-8 w-8 opacity-30" />
                          <p className="text-sm">No slots found for this filter.</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    slotRows.map((slot) => (
                      <TableRow key={slot.id} className={slot.status === "blocked" ? "opacity-60" : ""} data-state={selected.has(slot.id) ? "selected" : undefined}>
                        {!readOnly && <TableCell>
                          <Checkbox
                            aria-label={`Select ${slotTimeLabel(slot)}`}
                            checked={isSelectable(slot) && selected.has(slot.id)}
                            disabled={!isSelectable(slot)}
                            onCheckedChange={(v) => toggleOne(slot.id, v === true)}
                          />
                        </TableCell>}
                        <TableCell className="font-medium whitespace-nowrap">{slotTimeLabel(slot)}</TableCell>
                        <TableCell className="text-sm">{durationLabel(slot.durationMinutes)}</TableCell>
                        <TableCell className="text-sm">{slot.groundName}</TableCell>
                        <TableCell className="text-sm"><SlotCustomer slot={slot} /></TableCell>
                        <TableCell className="font-mono text-xs">
                          {slot.booking ? (
                            <Link href={`/dashboard/bookings/${slot.booking.id}`} className="text-primary hover:underline">#{slot.booking.bookingNumber}</Link>
                          ) : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-sm font-medium whitespace-nowrap"><SlotPrice slot={slot} formatPrice={slotPriceLabel} showPercent /></TableCell>
                        <TableCell><SlotStatusPill slot={slot} /></TableCell>
                        {!readOnly && <TableCell className="text-right">
                          <SlotRowActions slot={slot} onHistory={setHistoryOf} onBlockBooked={setBlockingBooked} onDiscount={editDiscount && canDiscountSlot(slot) ? () => editDiscount([slot]) : undefined} />
                        </TableCell>}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </>
          )}
          {!isError && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p role="status" className="text-sm text-muted-foreground">
                {loading ? "Loading slots…" : (
                  <>
                    {total > 0 ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total} slots` : "Showing 0 slots"}
                    {" · "}<span className="font-medium">{groundName}</span>
                    {" · "}{formatSlotDate(date)}
                  </>
                )}
              </p>
              <PaginationControls page={page} totalPages={totalPages} disabled={loading} onChange={(next) => { setPage(next); clearSelection(); }} />
            </div>
          )}
        </Card>
      </FilterResults>
      {discountSlots.length > 0 && <SlotDiscountDialog slots={discountSlots} onClose={() => setDiscountSlots([])} />}
      <SlotHistorySheet slot={historyOf} onClose={() => setHistoryOf(null)} />
      <BlockBookedSlotDialog slot={blockingBooked} onClose={() => setBlockingBooked(null)} />
    </div>
  );
}
