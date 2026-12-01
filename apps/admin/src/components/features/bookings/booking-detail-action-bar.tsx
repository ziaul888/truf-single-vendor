"use client";

import { Button } from "@/components/ui/button";
import { MobileActionBar } from "@/components/features/mobile-action-bar";
import type { BookingDetail } from "@/types/booking";
import { Banknote, CheckCircle2, Undo2, UserX, XCircle } from "lucide-react";
import { canCollectPayment, canMarkNoShow, isAwaitingWalletVerification, isCancellable } from "./booking-status-helpers";
import { cn } from "@/lib/utils";

export type DetailAction = "confirm" | "collect" | "noShow" | "undoNoShow" | "cancel";

/** The detail page's main actions for this booking, in the order the bar shows them. */
export function detailActions(booking: BookingDetail, canConfirm: boolean): DetailAction[] {
  const actions: DetailAction[] = [];
  if (canConfirm) actions.push("confirm");
  if (canCollectPayment(booking)) actions.push("collect");
  if (canMarkNoShow(booking)) actions.push("noShow");
  if (booking.status === "no_show") actions.push("undoNoShow");
  if (isCancellable(booking)) actions.push("cancel");
  return actions;
}

interface BookingDetailActionBarProps {
  booking: BookingDetail;
  actions: DetailAction[];
  /** Opens the same dialog as the header buttons. */
  onAction: (action: DetailAction) => void;
}

/** The button label for one action, shared by the header (desktop) and the sticky bar (phones). */
export function detailActionLabel(action: DetailAction, booking: BookingDetail): React.ReactNode {
  switch (action) {
    case "confirm":
      return <><CheckCircle2 className="h-4 w-4" />{isAwaitingWalletVerification(booking) ? booking.cancelRequestedAt ? "Verify and cancel" : booking.balanceUnderReview ? "Verify balance" : "Verify" : "Confirm"}</>;
    case "collect":
      return <><Banknote className="h-4 w-4" />Collect</>;
    case "noShow":
      return <><UserX className="h-4 w-4" />No-show</>;
    case "undoNoShow":
      return <><Undo2 className="h-4 w-4" />Undo No-show</>;
    case "cancel":
      return <><XCircle className="h-4 w-4" />{isAwaitingWalletVerification(booking) ? "Reject payment" : booking.paid > 0 ? "Cancel & Refund" : "Cancel"}</>;
  }
}

export function detailActionVariant(action: DetailAction): "default" | "destructive" | "outline" {
  return action === "cancel" ? "destructive" : action === "confirm" ? "default" : "outline";
}

/**
 * The detail page's main actions live in exactly one place per viewport:
 * the header on desktop, the sticky bar below on phones. The Quick Actions
 * card keeps only the actions that exist nowhere else.
 */
export function BookingDetailActionBar({ booking, actions, onAction }: BookingDetailActionBarProps) {
  if (actions.length === 0) return null;

  return (
    // An odd last button takes the full row.
    <MobileActionBar className="grid grid-cols-2 gap-2 [&>:last-child:nth-child(odd)]:col-span-2">
      {actions.map((a) => (
        <Button key={a} variant={detailActionVariant(a)} className={cn("h-auto min-h-12 whitespace-normal", a === "confirm" && "bg-green-600 text-white hover:bg-green-700")}
          onClick={() => onAction(a)}>
          {detailActionLabel(a, booking)}
        </Button>
      ))}
    </MobileActionBar>
  );
}
