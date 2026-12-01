"use client";

import { useForm, useWatch, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { ResponsiveDialogContent, sheetFooterClassName } from "@/components/responsive-dialog-content";
import { useRecordPayment } from "@/hooks/useBookings";
import { applyApiErrors, toApiFailure } from "@/lib/api-error";
import { fromMinorUnits, toMinorUnits } from "@/lib/ground-format";
import { slotPriceLabel } from "@/lib/slot-format";
import { OFFLINE_METHODS, isWalletMethod, type Booking } from "@/types/booking";
import { OptionalTrxIdSchema } from "@/validations/wallet";
import { Banknote } from "lucide-react";
import { toast } from "sonner";
import { PAYMENT_METHOD_LABEL, isAwaitingWalletVerification } from "./booking-status-helpers";
import { TrxIdField } from "./trx-id-field";
import { keepKeyboardClosed } from "./keep-keyboard-closed";

const paymentSchema = (dueMajor: number) =>
  z.object({
    amount: z.coerce.number()
      .positive("Enter an amount above 0")
      .max(dueMajor, `Can't be more than the ${slotPriceLabel(toMinorUnits(dueMajor))} due`),
    method: z.enum(OFFLINE_METHODS),
    reference: OptionalTrxIdSchema,
    note: z.string().trim().max(500, "Keep the note under 500 characters"),
  });
type PaymentForm = z.infer<ReturnType<typeof paymentSchema>>;

interface CollectPaymentDialogProps {
  booking: Booking;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

/** Records cash, a bank transfer, bKash or Nagad (with an optional TrxID) against what's still due. */
export function CollectPaymentDialog({ booking, open, onOpenChange }: CollectPaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="md:max-w-md" onOpenAutoFocus={keepKeyboardClosed}>
        {open && (isAwaitingWalletVerification(booking)
          ? <UnderReview onClose={() => onOpenChange(false)} />
          : <CollectPaymentForm booking={booking} onClose={() => onOpenChange(false)} />)}
      </ResponsiveDialogContent>
    </Dialog>
  );
}

function CollectPaymentForm({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const record = useRecordPayment();
  const dueMajor = fromMinorUnits(booking.due);
  const form = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema(dueMajor)) as Resolver<PaymentForm>,
    defaultValues: { amount: dueMajor, method: "cash", reference: "", note: "" },
  });
  const { register, control, handleSubmit, formState: { errors } } = form;
  const wallet = isWalletMethod(useWatch({ control, name: "method" }));

  function onSubmit(values: PaymentForm) {
    const reference = isWalletMethod(values.method) && values.reference ? values.reference : undefined;
    record.mutate(
      { id: booking.id, amount: toMinorUnits(values.amount), method: values.method, reference, note: values.note || undefined },
      {
        onSuccess: () => {
          toast.success(`${slotPriceLabel(toMinorUnits(values.amount))} recorded on ${booking.bookingNumber}`);
          onClose();
        },
        onError: (err) => {
          const failure = toApiFailure(err);
          if (!applyApiErrors(form, failure, { PAYMENT_EXCEEDS_DUE: "amount", REFERENCE_ALREADY_USED: "reference" })) toast.error(failure.error);
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Banknote className="h-5 w-5 text-green-600" />Collect Payment
        </DialogTitle>
        <DialogDescription>
          {slotPriceLabel(booking.due)} is due on <span className="font-mono font-medium">{booking.bookingNumber}</span>.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-amount">Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 select-none text-sm font-medium text-muted-foreground">৳</span>
              <Input id="pay-amount" type="number" step="0.01" min={0} max={dueMajor} className="pl-7" {...register("amount")} />
            </div>
            {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Method</Label>
            <Controller control={control} name="method" render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {OFFLINE_METHODS.map((m) => <SelectItem key={m} value={m}>{PAYMENT_METHOD_LABEL[m]}</SelectItem>)}
                </SelectContent>
              </Select>
            )} />
          </div>
        </div>
        {wallet && <TrxIdField id="pay-reference" registration={register("reference")} error={errors.reference?.message} />}
        <div className="space-y-1.5">
          <Label htmlFor="pay-note">Note <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Textarea id="pay-note" rows={2} className="resize-none" placeholder="e.g. Paid at the counter" {...register("note")} />
          {errors.note && <p className="text-xs text-destructive">{errors.note.message}</p>}
        </div>
      </div>

      <DialogFooter className={sheetFooterClassName}>
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={record.isPending}>{record.isPending ? "Recording…" : "Record Payment"}</Button>
      </DialogFooter>
    </form>
  );
}

/** A bKash / Nagad payment is waiting to be verified: collecting now would charge twice. */
function UnderReview({ onClose }: { onClose: () => void }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Payment being verified</DialogTitle>
        <DialogDescription>
          The customer sent a bKash / Nagad payment for this booking. Verify or reject it on Confirm Bookings before collecting anything.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter className={sheetFooterClassName}><Button type="button" variant="outline" onClick={onClose}>Close</Button></DialogFooter>
    </>
  );
}
