"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BLOCK_REASON_LABEL, formatSlotDate } from "@/lib/slot-format";
import type { Closure } from "@/types/slot";
import { Unlock } from "lucide-react";

export type ClosureStatus = "upcoming" | "active" | "ended" | "lifted";

export const CLOSURE_STATUS: Record<ClosureStatus, { label: string; cls: string }> = {
  upcoming: { label: "Upcoming", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  active:   { label: "Active",   cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  ended:    { label: "Ended",    cls: "bg-muted text-muted-foreground" },
  lifted:   { label: "Lifted",   cls: "bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300" },
};

export function closureStatusOf(c: Closure, today: string): ClosureStatus {
  if (c.liftedAt) return "lifted";
  if (c.toDate < today) return "ended";
  return c.fromDate > today ? "upcoming" : "active";
}

export function closureDateRange(c: Closure): string {
  return c.fromDate === c.toDate
    ? formatSlotDate(c.fromDate)
    : `${formatSlotDate(c.fromDate)} – ${formatSlotDate(c.toDate)}`;
}

interface ClosureCardListProps {
  closures: Closure[];
  today: string;
  isAdmin: boolean;
  groundNames: (ids: string[]) => string;
  liftBusy: boolean;
  onLift: (closure: Closure) => void;
}

/** The venue closures table as stacked cards for phones, with a full-size Lift. */
export function ClosureCardList({ closures, today, isAdmin, groundNames, liftBusy, onLift }: ClosureCardListProps) {
  return (
    <ul className="divide-y">
      {closures.map((c) => {
        const status = closureStatusOf(c, today);
        const canLift = isAdmin && !c.liftedAt && status !== "ended";
        return (
          <li key={c.id} className={cn("px-4 py-3", status === "lifted" && "opacity-60")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-sm">
                <p className="font-medium">{closureDateRange(c)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {groundNames(c.groundIds)} · {BLOCK_REASON_LABEL[c.reason]}
                </p>
                {c.note && <p className="truncate text-xs text-muted-foreground" title={c.note}>{c.note}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  Customers see: {c.publicLabel ?? "Closed"} · by {c.createdBy?.name ?? "—"}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", CLOSURE_STATUS[status].cls)}>
                  {CLOSURE_STATUS[status].label}
                </span>
                {c.liftedBy && <span className="text-[11px] text-muted-foreground">by {c.liftedBy.name}</span>}
                {canLift && (
                  <Button
                    variant="outline"
                    className="h-10 gap-1.5 text-green-600 hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-900/20"
                    disabled={liftBusy}
                    onClick={() => onLift(c)}
                  >
                    <Unlock className="h-4 w-4" /> Lift
                  </Button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
