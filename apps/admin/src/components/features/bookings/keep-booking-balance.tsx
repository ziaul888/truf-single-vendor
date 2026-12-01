"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ResponsiveDialogContent, sheetFooterClassName } from "@/components/responsive-dialog-content";
import { useKeepBookingWithBalance } from "@/hooks/useBookings";
import { useMe } from "@/hooks/useMe";
import { toApiFailure } from "@/lib/api-error";
import { slotPriceLabel } from "@/lib/slot-format";
import type { Booking } from "@/types/booking";

export function KeepBookingBalance({ booking }: { booking: Booking }) {
  const audience = useDashboardAudience();
  const { data: me } = useMe(audience);
  const keep = useKeepBookingWithBalance();
  const [open, setOpen] = useState(false);
  const canManage = me?.role === "admin" || me?.role === "owner";
  if (!canManage || (!open && !booking.canKeepWithBalance)) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (!keep.isPending) {
        keep.reset();
        setOpen(next);
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="min-h-11 w-full whitespace-normal sm:w-auto">
          Keep booking with balance due
        </Button>
      </DialogTrigger>
      <ResponsiveDialogContent className="md:max-w-md">
        <DialogHeader>
          <DialogTitle>Keep booking with balance due?</DialogTitle>
          <DialogDescription>
            The slot will stay reserved past the online payment deadline. The customer can pay the remaining {slotPriceLabel(booking.due)} at the venue.
          </DialogDescription>
        </DialogHeader>
        {keep.isError && <p role="alert" className="text-sm text-destructive">{toApiFailure(keep.error).error}</p>}
        <DialogFooter className={sheetFooterClassName}>
          <Button type="button" variant="outline" className="min-h-11" disabled={keep.isPending} onClick={() => setOpen(false)}>
            Go back
          </Button>
          <Button type="button" className="min-h-11" disabled={keep.isPending || !booking.canKeepWithBalance} onClick={() => {
            keep.mutate(booking.id, {
              onSuccess: () => {
                setOpen(false);
                toast.success("Booking kept. Balance due at the venue.");
              },
            });
          }}>
            {keep.isPending ? "Saving…" : "Keep booking"}
          </Button>
        </DialogFooter>
      </ResponsiveDialogContent>
    </Dialog>
  );
}
