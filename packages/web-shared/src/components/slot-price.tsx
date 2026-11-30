import type { SlotPricing } from "@/types/slot";

export function SlotPrice({ slot, formatPrice, showPercent = false }: {
  slot: SlotPricing;
  formatPrice: (price: number) => string;
  showPercent?: boolean;
}) {
  if (slot.basePrice === undefined) {
    return <>{formatPrice(slot.price)}</>;
  }
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      {slot.basePrice !== slot.price && <del className="opacity-75">{formatPrice(slot.basePrice)}</del>}
      <span className="font-semibold">{formatPrice(slot.price)}</span>
      {showPercent && slot.discountPercent !== undefined && <span className="text-muted-foreground">−{slot.discountPercent}%</span>}
    </span>
  );
}
