"use client";

import type { FilterValue } from "@/lib/filter-values";

import { FilterResults } from "@/components/features/filter-results";
import { DashboardBackLink, DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { useState } from "react";
import { History } from "lucide-react";
import { AdminFilterMenu, filterSelectionLabel, filterOptions, namedOptions } from "@/components/features/admin-filter-menu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { PaginationControls } from "@/components/features/pagination-controls";
import { SlotEventCardList } from "@/components/features/slots/slot-event-card-list";
import { useSlotEvents } from "@/hooks/useSlots";
import { hasGroundChoice, useGrounds } from "@/hooks/useGrounds";
import { useMe } from "@/hooks/useMe";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { useUsers } from "@/hooks/useUsers";
import { toApiFailure } from "@/lib/api-error";
import {
  BLOCK_REASON_LABEL, SLOT_EVENT_LABEL, formatEventTime, formatSlotDate, hourLabel,
} from "@/lib/slot-format";
import type { SlotEventAction } from "@/types/slot";

const PAGE_SIZE = 20;
const ACTIONS: SlotEventAction[] = ["block", "unblock", "close", "reopen"];

const ACTION_CLS: Record<SlotEventAction, string> = {
  block:   "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  close:   "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  unblock: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  reopen:  "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
};

// Every block, unblock and closure change across the venue, newest first.
export default function SlotActivityPage() {
  const [groundId, setGroundId] = useState("all");
  const [action,   setAction]   = useState<FilterValue<SlotEventAction> | "all">("all");
  const [userId,   setUserId]   = useState("all");
  const [from,     setFrom]     = useState("");
  const [to,       setTo]       = useState("");
  const [page,     setPage]     = useState(1);

  const { data: grounds } = useGrounds();
  const { data: me } = useMe(useDashboardAudience());
  // The staff list is admin-only, so managers don't get the "who" filter.
  const staff = useUsers({ page: 1, limit: 100, search: "" }, { enabled: me?.role === "admin" || me?.role === "owner" });

  // The API needs both dates or neither.
  const range = from && to ? { from, to } : {};
  const events = useSlotEvents({
    groundId, action: action === "all" ? undefined : action, userId: userId === "all" ? undefined : userId,
    ...range, page, limit: PAGE_SIZE,
  });

  const rows = events.data?.data ?? [];
  const total = events.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const filtered = groundId !== "all" || action !== "all" || userId !== "all" || from || to;

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title="Slot activity"
        description="See who blocked, unblocked or closed slots, and when."
        back={<DashboardBackLink href="/dashboard/slots">Back to slots</DashboardBackLink>}
      />

      <div className="flex flex-wrap items-center gap-2">
        <AdminFilterMenu
          values={{ groundId, action, userId, from, to }}
          fields={[
            ...(hasGroundChoice(grounds) ? [{ key: "groundId" as const, label: "Grounds", options: namedOptions(grounds) }] : []),
            { key: "action", label: "Actions", options: filterOptions(ACTIONS, SLOT_EVENT_LABEL) },
            ...(staff.data?.data.length ? [{ key: "userId" as const, label: "Staff", options: namedOptions(staff.data.data) }] : []),
            { key: "from", label: "Slot date from", date: true, maxFrom: "to" },
            { key: "to", label: "Slot date to", date: true, minFrom: "from" },
          ]}
          validate={({ from, to }) =>
            Boolean(from) !== Boolean(to) ? "Pick both dates." : from > to && to ? "The end date must come after the start date." : undefined
          }
          onApply={(values) => {
            setGroundId(values.groundId);
            setAction(values.action as typeof action);
            setUserId(values.userId);
            setFrom(values.from);
            setTo(values.to);
            setPage(1);
          }}
        >
          {hasGroundChoice(grounds) && (
            <Select value={groundId} onValueChange={reset(setGroundId)}>
              <SelectTrigger className="h-9 w-44"><SelectValue>{filterSelectionLabel(groundId)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grounds</SelectItem>
                {grounds?.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Select value={action} onValueChange={reset((v: string) => setAction(v as SlotEventAction | "all"))}>
            <SelectTrigger className="h-9 w-48"><SelectValue>{filterSelectionLabel(action)}</SelectValue></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              {ACTIONS.map((a) => <SelectItem key={a} value={a}>{SLOT_EVENT_LABEL[a]}</SelectItem>)}
            </SelectContent>
          </Select>
          {staff.data && (
            <Select value={userId} onValueChange={reset(setUserId)}>
              <SelectTrigger className="h-9 w-40"><SelectValue>{filterSelectionLabel(userId)}</SelectValue></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Anyone</SelectItem>
                {staff.data.data.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <div className="flex flex-col gap-1.5 md:flex-row md:items-center">
            <Input type="date" aria-label="Slot date from" value={from} onChange={(e) => reset(setFrom)(e.target.value)} className="h-9 w-full md:w-40" />
            <span className="text-sm text-muted-foreground">to</span>
            <Input type="date" aria-label="Slot date to" min={from} value={to} onChange={(e) => reset(setTo)(e.target.value)} className="h-9 w-full md:w-40" />
          </div>
          {filtered && (
            <Button variant="ghost" size="sm" className="h-9 text-muted-foreground" onClick={() => {
              setGroundId("all"); setAction("all"); setUserId("all"); setFrom(""); setTo(""); setPage(1);
            }}>
              Clear
            </Button>
          )}
        </AdminFilterMenu>
      </div>
      {(from && !to) || (!from && to) ? <p className="-mt-3 text-xs text-muted-foreground">Pick both dates to filter by slot date.</p> : null}

      <FilterResults updating={events.isFetching}>
        <Card className="overflow-hidden">
          {events.isLoading ? (
            <div className="space-y-px p-4">{[...Array(6)].map((_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />)}</div>
          ) : events.isError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p role="alert" className="text-sm text-destructive">{toApiFailure(events.error).error}</p>
              <Button variant="outline" size="sm" disabled={events.isFetching} onClick={() => void events.refetch()}>Try again</Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
              <History className="h-8 w-8 opacity-30" />
              <p className="text-sm">No activity{filtered ? " for these filters" : " yet"}.</p>
            </div>
          ) : (
            <>
              <div className="md:hidden">
                <SlotEventCardList events={rows} />
              </div>
              <Table className="hidden min-w-[720px] md:table">
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead>When</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Slot</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-sm">{formatEventTime(e.createdAt)}</TableCell>
                    <TableCell>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", ACTION_CLS[e.action])}>{SLOT_EVENT_LABEL[e.action]}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="font-medium">{e.groundName}</span>
                      <span className="block text-xs text-muted-foreground">{formatSlotDate(e.date)} · {hourLabel(e.startHour, e.startMinute ?? (Number(e.startTime?.slice(3, 5)) || 0))}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {e.reason ? BLOCK_REASON_LABEL[e.reason] : <span className="text-muted-foreground">—</span>}
                      {e.note && <span className="block max-w-[240px] truncate text-xs text-muted-foreground" title={e.note}>{e.note}</span>}
                    </TableCell>
                    <TableCell className="text-sm">{e.user?.name ?? <span className="text-muted-foreground">System / removed account</span>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              </Table>
            </>
          )}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Showing {total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} events
              </p>
              <PaginationControls page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          )}
        </Card>
      </FilterResults>
    </div>
  );
}
