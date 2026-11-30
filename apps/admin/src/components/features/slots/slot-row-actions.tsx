"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Ban, Eye, History, Percent, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBlockSlot, useUnblockSlot, type Slot } from "@/hooks/useSlots";
import { toApiFailure } from "@/lib/api-error";
import { BLOCK_REASON_LABEL, slotTimeLabel } from "@/lib/slot-format";
import { BLOCK_REASONS, type BlockReason } from "@/types/slot";
import { blockedToast } from "./block-booked-slot-dialog";

const BLOCK_BTN = "text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20";
const UNBLOCK_BTN = "text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20";
const ROW_SIZE = "h-7 px-2 text-xs gap-1";
// The phone card list: 40px buttons, starting at the card's left edge.
const LARGE_SIZE = "h-10 px-3 gap-1.5";

interface Props {
  slot: Slot;
  onHistory: (slot: Slot) => void;
  /** Booked slots ask first: blocking cancels and refunds the booking. */
  onBlockBooked: (slot: Slot) => void;
  onDiscount?: () => void;
  large?: boolean;
}

/**
 * History, View booking, Block and Unblock for one slot row.
 * Free slots block straight away; booked ones go through a confirm; held ones (customer paying) can't be blocked.
 */
export function SlotRowActions({ slot, onHistory, onBlockBooked, onDiscount, large }: Props) {
  const block = useBlockSlot();
  const unblock = useUnblockSlot();
  const busy = block.isPending || unblock.isPending;
  const size = large ? LARGE_SIZE : ROW_SIZE;

  function handleBlock(reason: BlockReason) {
    block.mutate(
      { id: slot.id, reason },
      {
        onSuccess: (res) => blockedToast(reason, res.cancelledBooking),
        onError: (err) => toast.error(toApiFailure(err).error),
      },
    );
  }

  function handleUnblock() {
    unblock.mutate(slot.id, {
      onSuccess: () => toast.success("Slot unblocked"),
      onError: (err) => toast.error(toApiFailure(err).error),
    });
  }

  return (
    <div className={cn("flex items-center gap-1", large ? "flex-wrap" : "justify-end")}>
      <Button
        variant="ghost" size="sm" className={size}
        onClick={() => onHistory(slot)}
        aria-label={`History of ${slotTimeLabel(slot)}`}
      >
        <History className="h-3 w-3" /> History
      </Button>
      {onDiscount && (
        <Button variant="ghost" size="sm" className={size} onClick={onDiscount} disabled={busy}>
          <Percent className="h-3 w-3" /> {slot.discountPercent ? "Edit discount" : "Discount"}
        </Button>
      )}
      {slot.booking && (
        <Button variant="ghost" size="sm" className={size} asChild>
          <Link href={`/dashboard/bookings/${slot.booking.id}`}><Eye className="h-3 w-3" /> View</Link>
        </Button>
      )}
      {!slot.hasStarted && slot.status === "available" && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className={cn(size, BLOCK_BTN)} disabled={busy}>
              <Ban className="h-3 w-3" /> Block
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="text-xs">Reason</DropdownMenuLabel>
            {BLOCK_REASONS.map((r) => (
              <DropdownMenuItem key={r} onSelect={() => handleBlock(r)}>{BLOCK_REASON_LABEL[r]}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {!slot.hasStarted && slot.status === "booked" && (
        <Button variant="ghost" size="sm" className={cn(size, BLOCK_BTN)} onClick={() => onBlockBooked(slot)}>
          <Ban className="h-3 w-3" /> Block
        </Button>
      )}
      {!slot.hasStarted && slot.status === "blocked" && (
        <Button
          variant="ghost" size="sm" className={cn(size, UNBLOCK_BTN)}
          disabled={busy}
          onClick={handleUnblock}
        >
          <Unlock className="h-3 w-3" /> Unblock
        </Button>
      )}
    </div>
  );
}
