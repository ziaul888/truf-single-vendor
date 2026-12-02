"use client";

import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBookingDetail } from "@/hooks/useBookings";
import { toApiFailure } from "@/lib/api-error";
import { ArrowLeft, SearchX } from "lucide-react";
import {
  BOOKING_STATUS_LABEL, bookingStatusVariant, canMarkNoShow, isAwaitingCardPayment, isCancellable,
} from "@/components/features/bookings/booking-status-helpers";
import { cn } from "@/lib/utils";
import { BookingDetailSidebar } from "@/components/features/bookings/booking-detail-sidebar";
import { BookingDetailActionBar, detailActionLabel, detailActionVariant, detailActions } from "@/components/features/bookings/booking-detail-action-bar";
import {
  BookingCustomerCard, BookingInfoCard, BookingPaymentCard,
} from "@/components/features/bookings/booking-detail-cards";
import { CancelDialog } from "@/components/features/bookings/cancel-dialog";
import { ConfirmDialog } from "@/components/features/bookings/confirm-dialog";
import { CollectPaymentDialog } from "@/components/features/bookings/collect-payment-dialog";
import { EditBookingDialog } from "@/components/features/bookings/edit-booking-dialog";
import { NoShowDialog, UndoNoShowDialog, noShowTargetOf } from "@/components/features/bookings/no-show-dialog";
import { PayAtVenueBadge } from "@/components/features/bookings/pay-at-venue-badge";
import { RefundCard } from "@/components/features/bookings/refund-card";
import { CancelRequestedBadge } from "@/components/features/bookings/wallet-payment-info";
import { SeriesCard } from "@/components/features/booking-series/series-card";

type DialogName = "cancel" | "confirm" | "collect" | "edit" | "noShow" | "undoNoShow" | null;

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-muted ${className}`} />;
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <SkeletonBlock className="h-8 w-48" />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <SkeletonBlock className="h-52" /><SkeletonBlock className="h-48" /><SkeletonBlock className="h-44" />
        </div>
        <div className="space-y-6">
          <SkeletonBlock className="h-48" /><SkeletonBlock className="h-56" /><SkeletonBlock className="h-40" />
        </div>
      </div>
    </div>
  );
}

function NotFoundState({ notFound, onRetry }: { notFound: boolean; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
        <SearchX className="h-6 w-6 text-muted-foreground" />
      </div>
      <div>
        <p className="text-lg font-semibold">{notFound ? "Booking not found" : "Couldn't load this booking"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {notFound ? "It may have been removed, or the link is wrong." : "Check your connection and try again."}
        </p>
      </div>
      <div className="flex gap-2">
        {!notFound && <Button variant="outline" onClick={onRetry}>Try again</Button>}
        <Button asChild><Link href="/dashboard/bookings"><ArrowLeft className="mr-2 h-4 w-4" />All bookings</Link></Button>
      </div>
    </div>
  );
}

export default function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: booking, isLoading, isError, isFetching, error, refetch } = useBookingDetail(id);
  const [dialog, setDialog] = useState<DialogName>(null);
  const closeDialog = (open: boolean) => { if (!open) setDialog(null); };

  if (isLoading) return <DetailSkeleton />;

  const errorStatus = isAxiosError(error) ? error.response?.status : undefined;
  const refreshFailed = isError && booking?.needsDetailRefresh && (errorStatus === undefined || errorStatus >= 500);
  if (!booking || (isError && !refreshFailed)) {
    const code = isError ? toApiFailure(error).code : "BOOKING_NOT_FOUND";
    return <NotFoundState notFound={code === "BOOKING_NOT_FOUND" || code === "VALIDATION_FAILED"} onRetry={() => refetch()} />;
  }

  const canConfirm = booking.status === "pending" && !isAwaitingCardPayment(booking);
  const barActions = detailActions(booking, canConfirm);

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title={<>Booking <span className="font-mono text-muted-foreground">{booking.bookingNumber}</span></>}
        back={
          <Button variant="ghost" size="sm" className="-ml-2 px-2 text-muted-foreground" onClick={() => router.back()}>
            <ArrowLeft /> Back
          </Button>
        }
        details={
          <div className="flex flex-wrap items-center gap-2">
            {booking.payAtVenue && !booking.balanceDueAt && <PayAtVenueBadge />}
            {booking.cancelRequestedAt && booking.status === "pending" && <CancelRequestedBadge />}
            <Badge variant={bookingStatusVariant(booking.status)}>{BOOKING_STATUS_LABEL[booking.status]}</Badge>
          </div>
        }
      >
        {/* Desktop: the main actions live here (phones use the sticky bar below). */}
        {barActions.map((a) => (
          <Button
            key={a}
            variant={detailActionVariant(a)}
            className={cn("hidden lg:inline-flex", a === "confirm" && "bg-green-600 text-white hover:bg-green-700")}
            onClick={() => setDialog(a)}
          >
            {detailActionLabel(a, booking)}
          </Button>
        ))}
      </DashboardPageHeader>

      {refreshFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 text-sm">
          <p>Couldn’t refresh the payment and activity details.</p>
          <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {booking.status === "cancelled" && booking.refund && (
            <RefundCard booking={booking} detailsPending={booking.needsDetailRefresh} />
          )}
          <BookingInfoCard booking={booking} onEdit={booking.status === "cancelled" ? undefined : () => setDialog("edit")} />
          {booking.seriesId && <SeriesCard seriesId={booking.seriesId} currentBookingId={booking.id} />}
          <BookingCustomerCard booking={booking} />
          <BookingPaymentCard booking={booking} detailsPending={booking.needsDetailRefresh} />
        </div>

        <BookingDetailSidebar booking={booking} />
      </div>

      <BookingDetailActionBar booking={booking} actions={barActions} onAction={setDialog} />

      {isCancellable(booking) && (
        <CancelDialog booking={booking} open={dialog === "cancel"} onOpenChange={closeDialog} />
      )}
      {canConfirm && <ConfirmDialog booking={booking} open={dialog === "confirm"} onOpenChange={closeDialog} />}
      <CollectPaymentDialog booking={booking} open={dialog === "collect"} onOpenChange={closeDialog} />
      <EditBookingDialog booking={booking} open={dialog === "edit"} onOpenChange={closeDialog} />
      {canMarkNoShow(booking) && (
        <NoShowDialog booking={noShowTargetOf(booking)} open={dialog === "noShow"} onOpenChange={closeDialog} />
      )}
      {booking.status === "no_show" && (
        <UndoNoShowDialog booking={booking} open={dialog === "undoNoShow"} onOpenChange={closeDialog} />
      )}
    </div>
  );
}
