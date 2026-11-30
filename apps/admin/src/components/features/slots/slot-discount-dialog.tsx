"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SlotPrice } from "@/components/slot-price";
import { useUpdateSlotDiscount, type Slot } from "@/hooks/useSlots";
import { toApiFailure } from "@/lib/api-error";
import { slotPriceLabel, slotTimeLabel } from "@/lib/slot-format";

export const canDiscountSlot = (slot: Slot) => !slot.hasStarted && slot.status === "available";

export function SlotDiscountDialog({ slots, onClose }: { slots: Slot[]; onClose: () => void }) {
  const firstPercent = slots[0]?.discountPercent;
  const [value, setValue] = useState(firstPercent && slots.every((s) => s.discountPercent === firstPercent) ? String(firstPercent) : "");
  const [error, setError] = useState<string | null>(null);
  const discount = useUpdateSlotDiscount();
  const percent = Number(value);
  const validPercent = Number.isInteger(percent) && percent >= 1 && percent <= 99;
  const priced = slots.map((slot) => {
    const basePrice = slot.basePrice ?? slot.price;
    return { slot, basePrice, price: validPercent ? Math.round(basePrice * (100 - percent) / 100) : slot.price };
  });
  const validPrices = priced.every(({ price }) => price > 0);
  const canRemove = slots.some((slot) => slot.discountPercent !== undefined);

  async function save(percent: number | null) {
    setError(null);
    try {
      await discount.mutateAsync({ ids: slots.map((slot) => slot.id), percent });
      toast.success(percent === null ? "Discount removed" : "Discount saved");
      onClose();
    } catch (err) {
      setError(toApiFailure(err).error);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !discount.isPending) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{slots.length === 1 ? "Slot discount" : `Discount for ${slots.length} slots`}</DialogTitle>
          <DialogDescription>Enter a whole percentage from 1 to 99.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (validPercent && validPrices && !discount.isPending) void save(percent);
        }}>
          <div className="space-y-1.5">
            <Label htmlFor="slot-discount-percent">Discount (%)</Label>
            <Input id="slot-discount-percent" type="number" inputMode="numeric" min={1} max={99} step={1}
              value={value} onChange={(event) => { setValue(event.target.value); setError(null); }} disabled={discount.isPending} />
          </div>
          <ul aria-label="Slot prices" className="max-h-44 divide-y overflow-y-auto text-sm">
            {priced.map(({ slot, basePrice, price }) => (
              <li key={slot.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2">
                <span className="text-muted-foreground">{slot.groundName} · {slotTimeLabel(slot)}</span>
                <SlotPrice slot={{ basePrice, price }} formatPrice={slotPriceLabel} />
              </li>
            ))}
          </ul>
          {(error || (validPercent && !validPrices)) && (
            <p role="alert" className="text-sm text-destructive">{error ?? "Choose a smaller discount so each slot has a positive price."}</p>
          )}
          <DialogFooter>
            {canRemove && <Button type="button" variant="outline" disabled={discount.isPending} onClick={() => void save(null)}>Remove discount</Button>}
            <Button type="submit" disabled={!validPercent || !validPrices || discount.isPending}>
              {discount.isPending ? "Saving…" : "Save discount"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
