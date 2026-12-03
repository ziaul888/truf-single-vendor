"use client";

import { FilterResults } from "@/components/features/filter-results";
import { DashboardBackLink, DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { useState } from "react";
import { toast } from "sonner";
import { CalendarOff, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "@/components/features/confirm-dialog";
import { ClosureFormSheet } from "@/components/features/slots/closure-form-sheet";
import { ClosureCardList, CLOSURE_STATUS, closureDateRange, closureStatusOf } from "@/components/features/slots/closure-card-list";
import { PaginationControls } from "@/components/features/pagination-controls";
import { useClosures, useLiftClosure } from "@/hooks/useSlots";
import { useGrounds } from "@/hooks/useGrounds";
import { useMe } from "@/hooks/useMe";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { toApiFailure } from "@/lib/api-error";
import { venueToday, BLOCK_REASON_LABEL } from "@/lib/slot-format";
import type { Closure } from "@/types/slot";

const PAGE_SIZE = 10;

export default function ClosuresPage() {
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [lifting, setLifting] = useState<Closure | null>(null);

  const today = venueToday();
  const { data, isLoading, isError, isFetching, refetch } = useClosures(page, PAGE_SIZE);
  const { data: grounds } = useGrounds();
  const { data: me } = useMe(useDashboardAudience());
  const lift = useLiftClosure();
  const isAdmin = me?.role === "admin" || me?.role === "owner";

  const rows = data?.data ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  const groundNames = (ids: string[]) =>
    ids.length === 0 ? "All grounds" : ids.map((id) => grounds?.find((g) => g.id === id)?.name ?? "Removed ground").join(", ");
  const dateRange = closureDateRange;

  function confirmLift() {
    if (!lifting) return;
    lift.mutate(lifting.id, {
      onSuccess: (res) => toast.success(`Closure lifted; ${res.unblocked} slot${res.unblocked === 1 ? "" : "s"} reopened`),
      onError: (err) => toast.error(toApiFailure(err).error),
    });
    setLifting(null);
  }

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title="Venue closures"
        description="Close selected grounds or the entire venue for holidays or outages."
        back={<DashboardBackLink href="/dashboard/slots">Back to slots</DashboardBackLink>}
      >
        {isAdmin && (
          <Button variant="destructive" onClick={() => setCreating(true)}><CalendarOff /> Close venue</Button>
        )}
      </DashboardPageHeader>

      <FilterResults updating={isFetching}>
        <Card className="overflow-hidden">
          {isLoading ? (
            <div className="space-y-px p-4">{[...Array(4)].map((_, i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />)}</div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p role="alert" className="text-sm text-destructive">Couldn&apos;t load closures.</p>
              <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>Try again</Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <CalendarOff className="h-8 w-8 opacity-30" />
              <p className="text-sm">No closures yet.</p>
              {isAdmin && <p className="text-xs">Use “Close venue” for holidays like Eid.</p>}
            </div>
          ) : (
            <>
              <div className="md:hidden">
                <ClosureCardList closures={rows} today={today} isAdmin={isAdmin} groundNames={groundNames}
                  liftBusy={lift.isPending} onLift={setLifting} />
              </div>
              <Table className="hidden min-w-[900px] md:table">
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead>Dates</TableHead>
                  <TableHead>Grounds</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Customers see</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created by</TableHead>
                  {isAdmin && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => {
                  const status = closureStatusOf(c, today);
                  return (
                    <TableRow key={c.id} className={cn(status === "lifted" && "opacity-60")}>
                      <TableCell className="whitespace-nowrap font-medium">{dateRange(c)}</TableCell>
                      <TableCell className="max-w-[220px] truncate text-sm" title={groundNames(c.groundIds)}>{groundNames(c.groundIds)}</TableCell>
                      <TableCell className="text-sm" title={c.note ?? undefined}>
                        {BLOCK_REASON_LABEL[c.reason]}
                        {c.note && <span className="block max-w-[200px] truncate text-xs text-muted-foreground">{c.note}</span>}
                      </TableCell>
                      <TableCell className="text-sm">{c.publicLabel ?? <span className="text-muted-foreground">Closed</span>}</TableCell>
                      <TableCell>
                        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", CLOSURE_STATUS[status].cls)}>{CLOSURE_STATUS[status].label}</span>
                        {c.liftedBy && <span className="mt-0.5 block text-[11px] text-muted-foreground">by {c.liftedBy.name}</span>}
                      </TableCell>
                      <TableCell className="text-sm">{c.createdBy?.name ?? "—"}</TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          {!c.liftedAt && status !== "ended" && (
                            <Button
                              variant="ghost" size="sm"
                              className="h-7 gap-1 px-2 text-xs text-green-600 hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-900/20"
                              disabled={lift.isPending}
                              onClick={() => setLifting(c)}
                            >
                              <Unlock className="h-3 w-3" /> Lift
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
              </Table>
            </>
          )}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Showing {(data?.total ?? 0) === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, data?.total ?? 0)} of {data?.total ?? 0} closures
              </p>
              <PaginationControls page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          )}
        </Card>
      </FilterResults>

      {!isAdmin && me && <p className="text-xs text-muted-foreground">Only admins can create or lift closures.</p>}

      <ClosureFormSheet open={creating} onClose={() => setCreating(false)} />
      <ConfirmDialog
        open={!!lifting}
        title="Lift this closure?"
        description={lifting ? `${dateRange(lifting)} on ${groundNames(lifting.groundIds)} reopens for booking. Slots blocked separately stay blocked.` : ""}
        confirmLabel="Lift closure"
        destructive={false}
        onCancel={() => setLifting(null)}
        onConfirm={confirmLift}
      />
    </div>
  );
}
