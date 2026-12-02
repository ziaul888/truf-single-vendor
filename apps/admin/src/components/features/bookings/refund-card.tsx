"use client";

import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger,
} from "@/components/ui/dialog";
import { ResponsiveDialogContent, sheetFooterClassName } from "@/components/responsive-dialog-content";
import { useMarkRefundSent } from "@/hooks/useBookings";
import { toApiFailure } from "@/lib/api-error";
import { formatEventTime, slotPriceLabel } from "@/lib/slot-format";
import type { Booking, BookingDetail, BookingRefund, WalletRefund } from "@/types/booking";
import { PAYMENT_METHOD_LABEL } from "./booking-status-helpers";
import { keepKeyboardClosed } from "./keep-keyboard-closed";

const RefundReasonSchema = z.object({
  note: z.string().trim().min(1, "Enter the refund reason").max(200, "Keep the reason under 200 characters"),
});
type RefundReasonForm = z.infer<typeof RefundReasonSchema>;

type RefundBookingInfo = Pick<Booking, "id" | "bookingNumber" | "cancelReason">;
type RefundTransfer = BookingRefund & Partial<Pick<WalletRefund, "paymentId">>;

const refundTarget = (refund: BookingRefund) =>
  [PAYMENT_METHOD_LABEL[refund.method], refund.payerNumber].filter(Boolean).join(" ");

export function RefundCard({ booking, detailsPending }: { booking: BookingDetail; detailsPending?: boolean }) {
  if (!booking.refund) return null;
  const transfers: RefundTransfer[] = booking.walletRefunds ?? [booking.refund];
  return (
    <section aria-label="Wallet refunds" className="space-y-2 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-semibold">Wallet refunds</h2>
      {booking.cancelReason && (
        <p className="break-words text-sm text-muted-foreground">Cancellation reason: {booking.cancelReason}</p>
      )}
      {detailsPending ? (
        <p className="text-sm font-semibold">{booking.refund.sentAt ? "Refund sent" : "Refund to send"}</p>
      ) : (
        transfers.map((refund) => (
          <RefundTransferRow key={refund.paymentId ?? booking.id} booking={booking} refund={refund} />
        ))
      )}
    </section>
  );
}

export function RefundTransferRow({ booking, refund }: {
  booking: RefundBookingInfo;
  refund: RefundTransfer;
}) {
  const sent = Boolean(refund.sentAt);
  const Icon = sent ? CheckCircle2 : Undo2;
  return (
    <div className="min-w-0 space-y-1 rounded-lg border p-3 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <Icon aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
        {sent ? "Refund sent" : "To send"} · {slotPriceLabel(refund.amount)}
      </p>
      <p className="break-words text-muted-foreground">
        {refund.payerNumber ? `To ${refundTarget(refund)}` : `${PAYMENT_METHOD_LABEL[refund.method]} · verify the recipient in your wallet app`}
      </p>
      {refund.sentAt ? (
        <>
          <p className="text-xs text-muted-foreground">
            {formatEventTime(refund.sentAt)}{refund.sentBy && ` · ${refund.sentBy}`}
          </p>
          {refund.note && <p className="break-words text-muted-foreground">Refund reason or note: {refund.note}</p>}
        </>
      ) : (
        <RecordRefundButton booking={booking} refund={refund} />
      )}
    </div>
  );
}

function RecordRefundButton({ booking, refund }: { booking: RefundBookingInfo; refund: RefundTransfer }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" className="mt-2 min-h-11 w-full sm:w-auto">Mark refund sent</Button>
      </DialogTrigger>
      <ResponsiveDialogContent className="md:max-w-md" onOpenAutoFocus={keepKeyboardClosed}>
        <RefundSentFormBody booking={booking} refund={refund} onClose={() => setOpen(false)} />
      </ResponsiveDialogContent>
    </Dialog>
  );
}

function RefundSentFormBody({ booking, refund, onClose }: {
  booking: RefundBookingInfo;
  refund: RefundTransfer;
  onClose: () => void;
}) {
  const reasonId = useId();
  const markSent = useMarkRefundSent();
  const { register, handleSubmit, formState: { errors } } = useForm<RefundReasonForm>({
    resolver: zodResolver(RefundReasonSchema),
    defaultValues: { note: booking.cancelReason && booking.cancelReason.length <= 200 ? booking.cancelReason : "" },
  });

  function onSubmit({ note }: RefundReasonForm) {
    markSent.mutate(
      { id: booking.id, paymentId: refund.paymentId, note },
      {
        onSuccess: () => {
          toast.success(`Refund recorded for ${booking.bookingNumber}`);
          onClose();
        },
        onError: (err) => {
          const failure = toApiFailure(err);
          if (failure.code === "NO_REFUND_DUE") {
            toast.info("This refund has already been recorded. Check the updated list.");
            onClose();
            return;
          }
          toast.error(failure.error);
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <DialogHeader>
        <DialogTitle>Mark refund sent</DialogTitle>
        <DialogDescription>
          Record the refund of {slotPriceLabel(refund.amount)} for{" "}
          <span className="font-mono font-medium">{booking.bookingNumber}</span>{" "}
          after sending it in your {PAYMENT_METHOD_LABEL[refund.method]} app.
          {refund.payerNumber ? ` Recipient: ${refund.payerNumber}.` : " Verify the recipient in your wallet app."}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-1.5 py-3">
        <Label htmlFor={reasonId}>Refund reason</Label>
        <Textarea id={reasonId} rows={3} maxLength={200} className="resize-none"
          placeholder="For example, booking cancelled due to rain"
          required aria-invalid={Boolean(errors.note)}
          aria-describedby={errors.note ? `${reasonId}-error` : undefined}
          {...register("note")} />
        {errors.note && <p id={`${reasonId}-error`} role="alert" className="text-sm text-destructive">{errors.note.message}</p>}
      </div>

      <DialogFooter className={sheetFooterClassName}>
        <Button type="button" variant="outline" className="min-h-11" onClick={onClose} disabled={markSent.isPending}>Cancel</Button>
        <Button type="submit" className="min-h-11" disabled={markSent.isPending}>
          {markSent.isPending ? "Saving…" : "Mark refund sent"}
        </Button>
      </DialogFooter>
    </form>
  );
}
