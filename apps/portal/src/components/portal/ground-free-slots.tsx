"use client";

import { SlotPrice } from "@/components/slot-price";

import { createContext, useContext, useState, type ReactNode } from "react";
import { ArrowRight, Check } from "lucide-react";
import { PortalLink as Link } from "@/components/portal/turf-portal-scope";
import { PortalBottomAction } from "@/components/portal/portal-bottom-action";
import { useCheckoutOptions } from "@/hooks/useCheckoutOptions";
import { bookingSlotLimit } from "@/lib/booking-limits";
import { formatSlotsParam, slotCountLabel, slotPriceLabel, slotStartTime } from "@/lib/slot-format";
import { cn } from "@/lib/utils";
import type { PublicSlot } from "@/types/slot";

type SlotsByGround = Record<string, PublicSlot[] | null>;
type Selection = { groundId: string; times: string[] };

interface SearchSlots {
  freeByGround: SlotsByGround;
  selectedGround: string | undefined;
  selectedSlots: PublicSlot[];
  maxSlots: number;
  checkoutHref: string | undefined;
  toggleSlot: (groundId: string, time: string) => void;
}

const SearchSlotsContext = createContext<SearchSlots | null>(null);

/** Keep one selection and one mobile checkout action for the whole results list. */
export function GroundSearchSelection({ date, freeByGround, className, children }: {
  date: string; freeByGround: SlotsByGround; className: string; children: ReactNode;
}) {
  const { data: options } = useCheckoutOptions();
  const maxSlots = bookingSlotLimit(options);
  const [selection, setSelection] = useState<Selection>();
  const selectedSlots = selection
    ? (freeByGround[selection.groundId] ?? []).filter((slot) => selection.times.includes(slotStartTime(slot)))
    : [];
  const selectedGround = selectedSlots.length ? selection?.groundId : undefined;
  const checkoutHref = selectedGround && selectedSlots.length <= maxSlots
    ? `/checkout?${new URLSearchParams({ groundId: selectedGround, date, slots: formatSlotsParam(selectedSlots.map(slotStartTime), maxSlots) })}`
    : undefined;

  function toggleSlot(groundId: string, time: string) {
    const free = freeByGround[groundId]?.map(slotStartTime) ?? [];
    if (!free.includes(time)) return;
    setSelection((current) => {
      const times = current?.groundId === groundId ? current.times.filter((selected) => free.includes(selected)) : [];
      if (times.includes(time)) return { groundId, times: times.filter((selected) => selected !== time) };
      if (times.length >= maxSlots) return current;
      return { groundId, times: [...times, time] };
    });
  }

  return (
    <SearchSlotsContext.Provider value={{ freeByGround, selectedGround, selectedSlots, maxSlots, checkoutHref, toggleSlot }}>
      <div className={className}>{children}</div>
      {checkoutHref && (
        <PortalBottomAction mobileOnly>
          <SelectionAction slots={selectedSlots} href={checkoutHref} />
        </PortalBottomAction>
      )}
    </SearchSlotsContext.Provider>
  );
}

export function GroundFreeSlots({ groundId }: { groundId: string }) {
  const search = useContext(SearchSlotsContext);
  if (!search) throw new Error("GroundFreeSlots must be inside GroundSearchSelection");

  const free = search.freeByGround[groundId];
  const selected = search.selectedGround === groundId ? search.selectedSlots : [];
  const selectedTimes = new Set(selected.map(slotStartTime));
  const href = selected.length > 0 ? search.checkoutHref : undefined;

  // A failed load is not "no slots": say so instead of the empty state.
  if (free === null) return <p className="text-xs text-muted-foreground">Couldn’t load times for this date. Try again later.</p>;

  if (free.length === 0) return <p className="text-xs text-muted-foreground">No times available for online booking on this date.</p>;

  return (
    <div>
      <div className="mb-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <p className="font-semibold">
          {free.length} free {free.length === 1 ? "slot" : "slots"}
          {free.some((slot) => slot.isPeak) && <span className="font-normal"> · ★ peak hour</span>}
        </p>
        <p aria-live="polite">
          {selected.length > 0 ? `${selected.length} of ${search.maxSlots} selected` : `Choose up to ${slotCountLabel(search.maxSlots)}`}
        </p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {free.map((slot) => {
          const time = slotStartTime(slot);
          const pressed = selectedTimes.has(time);
          return (
            <li key={time}>
              <button
                type="button"
                aria-pressed={pressed}
                disabled={!pressed && selected.length >= search.maxSlots}
                onClick={() => search.toggleSlot(groundId, time)}
                className={cn(
                  "flex min-h-11 min-w-11 flex-col items-center justify-center rounded-lg border px-3 py-1.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
                  pressed ? "border-primary bg-primary text-primary-foreground" : "enabled:hover:border-primary enabled:hover:bg-primary/5",
                )}
              >
                <span className="flex items-center gap-1 text-sm font-semibold tabular-nums">
                  <Check aria-hidden className={cn("size-3.5", !pressed && "invisible")} />
                  {time}{slot.isPeak && <span className={cn(!pressed && "text-accent")}> ★</span>}
                </span>
                <span className="text-[10px] opacity-75"><SlotPrice slot={slot} formatPrice={slotPriceLabel} /></span>
              </button>
            </li>
          );
        })}
      </ul>
      {selected.length > search.maxSlots && (
        <p role="alert" className="mt-2 text-xs text-destructive">The booking limit changed. Remove slots to continue.</p>
      )}
      {href && (
        <div className="mt-3 hidden items-center gap-4 border-t pt-3 lg:flex">
          <SelectionAction slots={selected} href={href} />
        </div>
      )}
    </div>
  );
}

function SelectionAction({ slots, href }: { slots: PublicSlot[]; href: string }) {
  const subtotal = slots.reduce((sum, slot) => sum + slot.price, 0);
  return (
    <>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium">{slotCountLabel(slots.length)} selected</p>
        <p className="text-xs text-muted-foreground">{slotPriceLabel(subtotal)} subtotal</p>
      </div>
      <Link
        href={href}
        prefetch={false}
        data-football-kick
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Continue <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
      </Link>
    </>
  );
}
