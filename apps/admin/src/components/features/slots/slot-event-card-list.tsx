"use client";

import { cn } from "@/lib/utils";
import {
  BLOCK_REASON_LABEL, SLOT_EVENT_LABEL, formatEventTime, formatSlotDate, hourLabel,
} from "@/lib/slot-format";
import type { SlotEventAction, SlotEventListItem } from "@/types/slot";

const ACTION_CLS: Record<SlotEventAction, string> = {
  block:   "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  close:   "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  unblock: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  reopen:  "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
};

/**
 * The slot activity table as stacked cards for phones. Read-only like the
 * desktop rows (an audit log has no action), so cards carry no tap target.
 */
export function SlotEventCardList({ events }: { events: SlotEventListItem[] }) {
  return (
    <ul className="divide-y">
      {events.map((e) => (
        <li key={e.id} className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", ACTION_CLS[e.action])}>
              {SLOT_EVENT_LABEL[e.action]}
            </span>
            <span className="font-medium">{e.groundName}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatSlotDate(e.date)} · {hourLabel(e.startHour, e.startMinute ?? (Number(e.startTime?.slice(3, 5)) || 0))}
          </p>
          <p className="mt-1 text-sm">
            {e.reason ? BLOCK_REASON_LABEL[e.reason] : <span className="text-muted-foreground">—</span>}
            {e.note && <span className="block truncate text-xs text-muted-foreground" title={e.note}>{e.note}</span>}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {e.user?.name ?? "System / removed account"} · {formatEventTime(e.createdAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}
