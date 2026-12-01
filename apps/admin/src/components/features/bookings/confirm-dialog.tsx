"use client";

import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { ResponsiveDialogContent, sheetFooterClassName } from "@/components/responsive-dialog-content";
import { useCancelBooking, useConfirmBooking } from "@/hooks/useBookings";
import { toApiFailure } from "@/lib/api-error";
import { formatSlotDate, slotPriceLabel } from "@/lib/slot-format";
import { formatBookingSlots } from "@/lib/booking-slots";
import { OFFLINE_METHODS, isWalletMethod, type Booking } from "@/types/booking";
import { OptionalTrxIdSchema } from "@/validations/wallet";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, bookingMoneyBalance, hasBookingMoney, isAwaitingWalletVerification, paymentStatusVariant,
} from "./booking-status-helpers";
import { PayAtVenueBadge } from "./pay-at-venue-badge";
import { TrxIdField } from "./trx-id-field";
import { WalletPaymentRows } from "./wallet-payment-info";
import { keepKeyboardClosed } from "./keep-keyboard-closed";

const ConfirmSchema = z.object({
  markPaid: z.boolean(),
  method: z.enum(OFFLINE_METHODS),
  reference: OptionalTrxIdSchema,
  notifyCustomer: z.boolean(),
});
type ConfirmForm = z.infer<typeof ConfirmSchema>;

interface ConfirmDialogProps {
  booking: Booking | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

/**
 * Confirms a pending staff or pay-at-venue booking, optionally recording the payment and emailing the
 * customer. For a portal bKash / Nagad booking it is "Verify": the payment the customer sent is marked received.
 */
export function ConfirmDialog({ booking, open, onOpenChange }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="md:max-w-md" onOpenAutoFocus={keepKeyboardClosed}>
        {booking && <ConfirmForm key={booking.id} booking={booking} onClose={() => onOpenChange(false)} />}
      </ResponsiveDialogContent>
    </Dialog>
  );
}

function ConfirmForm({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const confirm = useConfirmBooking();
  const cancel = useCancelBooking();
  const verify = isAwaitingWalletVerification(booking);
  // A verified bKash / Nagad payment covers the total: nothing is left to mark paid.
  const hasDue = booking.due > 0 && !verify;
  const cancelAsked = verify && booking.cancelRequestedAt !== null;
  const actionLabel = cancelAsked ? "Verify payment and cancel" : booking.balanceUnderReview ? "Verify balance payment" : verify ? "Verify payment" : "Confirm booking";
  // No email on the booking: there is nobody to email, so the toggle is hidden and off.
  const hasEmail = booking.contact.email !== null;
  // A cash booking with booking money: verifying confirms it, the balance is still paid in cash at the venue.
  const balance = !booking.balanceUnderReview && booking.walletPayment && hasBookingMoney(booking) ? bookingMoneyBalance(booking, booking.walletPayment) : null;
  const { control, watch, register, handleSubmit, formState: { errors } } = useForm<ConfirmForm>({
    resolver: zodResolver(ConfirmSchema),
    defaultValues: { markPaid: false, method: "cash", reference: "", notifyCustomer: hasEmail },
  });
  const markPaid = watch("markPaid");
  const wallet = isWalletMethod(useWatch({ control, name: "method" }));

  function onSubmit(values: ConfirmForm) {
    if (cancelAsked) {
      cancel.mutate({ id: booking.id, refund: true, verifyRequestedWallet: true, notifyCustomer: values.notifyCustomer }, {
        onSuccess: () => { toast.success("Booking cancelled. Wallet refund due."); onClose(); },
        onError: (err) => { toast.error(toApiFailure(err).error); onClose(); },
      });
      return;
    }
    const paid = hasDue && values.markPaid;
    const reference = paid && isWalletMethod(values.method) && values.reference ? values.reference : undefined;
    confirm.mutate(
      { id: booking.id, markPaid: paid, method: paid ? values.method : undefined, reference, notifyCustomer: values.notifyCustomer },
      {
        onSuccess: (updated) => {
          if (updated.status === "cancelled") {
            toast.success("Balance deadline passed. Booking released.");
            onClose();
            return;
          }
          const what = verify ? "payment verified and booking confirmed" : `confirmed${paid ? " and payment recorded" : ""}`;
          toast.success(`Booking ${booking.bookingNumber} ${what}${values.notifyCustomer ? " · customer emailed" : ""}`);
          onClose();
        },
        onError: (err) => toast.error(toApiFailure(err).error),
      },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600" />{actionLabel}
        </DialogTitle>
        <DialogDescription>
          {verify
            ? <>Check your {PAYMENT_METHOD_LABEL[booking.walletPayment!.method]} app for this payment before you verify booking{" "}</>
            : <>Confirm booking{" "}</>}
          <span className="font-mono font-medium">{booking.bookingNumber}</span> for{" "}
          <span className="font-medium">{booking.contact.name}</span>?
          {cancelAsked && " This releases all slots and records the refund as due. Send the wallet refund from your payment app afterward."}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3 py-3">
        <div className="space-y-1.5 rounded-md border bg-muted/30 p-3 text-sm">
          <Row label="Ground">{booking.ground.name}</Row>
          <Row label="Date & Time">{formatSlotDate(booking.slot.date)} {formatBookingSlots(booking)}</Row>
          <Row label="Total">{slotPriceLabel(booking.total)}</Row>
          {verify && balance !== null
            ? <Row label={booking.balanceDueAt ? "Balance due before slot" : "Due at venue"}>{slotPriceLabel(balance)}</Row>
            : <Row label="Due">{slotPriceLabel(booking.due)}</Row>}
          <Row label="Payment">
            <span className="flex items-center gap-1.5">
              {booking.payAtVenue && !booking.balanceDueAt && <PayAtVenueBadge />}
              <Badge variant={paymentStatusVariant(booking.paymentStatus)} className="text-xs">{PAYMENT_STATUS_LABEL[booking.paymentStatus]}</Badge>
            </span>
          </Row>
          {booking.walletPayment && <WalletPaymentRows payment={booking.walletPayment} />}
        </div>

        <Separator />

        <div className="space-y-2.5">
          <div className="space-y-3 rounded-md border p-3">
            <div className="flex items-start gap-3">
              <Controller control={control} name="markPaid" render={({ field }) => (
                <Checkbox id="markPaid" className="mt-0.5" checked={hasDue && field.value} disabled={!hasDue}
                  onCheckedChange={(v) => field.onChange(Boolean(v))} />
              )} />
              <div>
                <Label htmlFor="markPaid" className="cursor-pointer font-medium">Mark payment as received</Label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {verify
                    ? balance !== null
                      ? `Verifying records the booking money the customer sent. The balance is ${slotPriceLabel(balance)}${booking.balanceDueAt ? " and is due before the slot" : " at the venue"}.`
                      : "Verifying records the payment the customer sent"
                    : hasDue ? `Record ${slotPriceLabel(booking.due)} collected now` : "Nothing due on this booking"}
                </p>
              </div>
            </div>
            {hasDue && markPaid && (
              <Controller control={control} name="method" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OFFLINE_METHODS.map((m) => <SelectItem key={m} value={m}>{PAYMENT_METHOD_LABEL[m]}</SelectItem>)}
                  </SelectContent>
                </Select>
              )} />
            )}
            {hasDue && markPaid && wallet && (
              <TrxIdField id="confirm-reference" registration={register("reference")} error={errors.reference?.message} />
            )}
          </div>
          {hasEmail ? (
            <div className="flex items-start gap-3 rounded-md border p-3">
              <Controller control={control} name="notifyCustomer" render={({ field }) => (
                <Checkbox id="sendEmail" className="mt-0.5" checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} />
              )} />
              <div>
                <Label htmlFor="sendEmail" className="cursor-pointer font-medium">{cancelAsked ? "Send cancellation email" : "Send confirmation email"}</Label>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {cancelAsked
                    ? "Send the customer a link to the cancelled booking and refund status."
                    : "Notify the customer with booking details"}
                </p>
              </div>
            </div>
          ) : (
            <p className="rounded-md border p-3 text-xs text-muted-foreground">No email on this booking, so the customer won&apos;t be emailed.</p>
          )}
        </div>
      </div>

      <DialogFooter className={sheetFooterClassName}>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" className="bg-green-600 text-white hover:bg-green-700" disabled={confirm.isPending || cancel.isPending}>
          <CheckCircle2 className="mr-1.5 h-4 w-4" />
          {confirm.isPending || cancel.isPending ? "Saving…" : actionLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}
