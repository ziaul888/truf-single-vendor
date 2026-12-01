"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hasGroundChoice, useGrounds } from "@/hooks/useGrounds";
import { formatSlotDate, slotPriceLabel } from "@/lib/slot-format";
import { formatBookingSlots } from "@/lib/booking-slots";
import { cn } from "@/lib/utils";
import type { Booking } from "@/types/booking";
import { Phone, UserX, XCircle, CalendarDays, Plus } from "lucide-react";
import { PAYMENT_STATUS_LABEL, canMarkNoShow, hasBookingMoney, isCancellable, paymentStatusVariant } from "./booking-status-helpers";
import { BookingPaidDue } from "./booking-paid-due";
import { StatusCell } from "./booking-status-cell";
import { PayAtVenueBadge } from "./pay-at-venue-badge";
import { RefundBadge } from "./refund-badge";
import { RepeatBadge } from "./repeat-badge";
import { WalletBadge } from "./wallet-payment-info";

const ACTION_BTN = "h-11 shrink-0 gap-1 px-2 text-xs [&_svg]:size-3.5";
const DANGER_BTN = "text-destructive hover:bg-destructive/10 hover:text-destructive";

interface BookingListCardsProps {
  bookings: Booking[];
  onCancel: (b: Booking) => void;
  onNoShow: (b: Booking) => void;
}

/** The bookings table as stacked cards for phones, where its ten columns would scroll sideways. */
export function BookingListCards({ bookings, onCancel, onNoShow }: BookingListCardsProps) {
  const { data: grounds } = useGrounds();
  const showGround = hasGroundChoice(grounds);

  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
        <CalendarDays className="h-8 w-8 opacity-30" />
        <p className="text-sm">No bookings found.</p>
        <Button variant="outline" size="sm" asChild className="mt-1">
          <Link href="/dashboard/bookings/new"><Plus className="h-4 w-4" /> Add booking</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="divide-y">
      {bookings.map((b) => (
        <BookingListCard key={b.id} booking={b} showGround={showGround} onCancel={onCancel} onNoShow={onNoShow} />
      ))}
    </ul>
  );
}

function BookingListCard({ booking: b, showGround, onCancel, onNoShow }: Omit<BookingListCardsProps, "bookings"> & {
  booking: Booking;
  showGround: boolean;
}) {
  return (
    <li className="space-y-2.5 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/dashboard/bookings/${b.id}`} className="block truncate font-medium hover:underline">{b.contact.name}</Link>
          <p className="truncate text-xs text-muted-foreground">
            {showGround && <>{b.ground.name} · </>}{formatSlotDate(b.slot.date)} · {formatBookingSlots(b)}
          </p>
          <a href={`tel:${b.contact.phone}`} className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <Phone className="h-3 w-3" />{b.contact.phone}
          </a>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums">{slotPriceLabel(b.total)}</p>
          <BookingPaidDue booking={b} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Link href={`/dashboard/bookings/${b.id}`} className="font-mono text-xs text-primary hover:underline">{b.bookingNumber}</Link>
        <Badge variant={paymentStatusVariant(b.paymentStatus)}>{PAYMENT_STATUS_LABEL[b.paymentStatus]}</Badge>
        {b.seriesId && <RepeatBadge />}
        {b.payAtVenue && <PayAtVenueBadge />}
        {b.refund && <RefundBadge refund={b.refund} />}
        {b.walletPayment && <WalletBadge payment={b.walletPayment} bookingMoney={hasBookingMoney(b)} />}
      </div>
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t pt-1.5">
        <StatusCell
          booking={b}
          onCancel={onCancel}
          triggerClassName="w-fit shrink-0 gap-1.5 rounded-lg px-2.5 text-xs font-medium [&>svg]:size-3.5"
        />
        <Button variant="outline" size="sm" className={ACTION_BTN} asChild>
          <Link href={`/dashboard/bookings/${b.id}`}>View</Link>
        </Button>
        {isCancellable(b) && (
          <Button variant="ghost" size="sm" className={cn(ACTION_BTN, DANGER_BTN)} onClick={() => onCancel(b)}>
            <XCircle aria-hidden />Cancel
          </Button>
        )}
        {canMarkNoShow(b) && (
          <Button variant="ghost" size="sm" className={cn(ACTION_BTN, DANGER_BTN)} onClick={() => onNoShow(b)}>
            <UserX aria-hidden />No-show
          </Button>
        )}
      </div>
    </li>
  );
}
