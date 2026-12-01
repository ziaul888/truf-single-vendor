"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FORMATS, type GroundFormat, type Sport, type Surface } from "@/types/ground";
import { FORMAT_LABEL } from "@/lib/portal-stub-data";
import { SPORT_META, SPORTS, SURFACE_LABEL, SURFACES } from "./sports";
import { groundsHref, type GroundsQuery } from "./grounds-query";
import { cn } from "@/lib/utils";

type Draft = { sport?: Sport; format?: GroundFormat; surface?: Surface };

const EMPTY_DRAFT: Draft = {};

/**
 * Phones only: the grounds filters as a bottom sheet instead of the
 * desktop sidebar squeezed into a w-72 popover. Picks are a draft until
 * Apply, so several filters can change in one go; Clear applies an
 * unfiltered list straight away. Desktop keeps the instant-link sidebar.
 */
export function GroundsFilterSheet({ query }: { query: GroundsQuery }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    sport: query.sport,
    format: query.format,
    surface: query.surface,
  });
  const activeCount = [query.sport, query.format, query.surface].filter(Boolean).length;

  function handleOpenChange(next: boolean) {
    // Reset the draft to the live filters every time the sheet opens.
    if (next) setDraft({ sport: query.sport, format: query.format, surface: query.surface });
    setOpen(next);
  }

  function apply(next: Draft) {
    router.push(groundsHref(query, next));
    setOpen(false);
  }

  const toggle = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: current[key] === value ? undefined : value }));

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <div className="shrink-0 md:hidden">
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="relative"
            aria-label={activeCount > 0 ? `Filters, ${activeCount} active` : "Filters"}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {activeCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                {activeCount}
              </span>
            )}
          </Button>
        </SheetTrigger>
      </div>
      <SheetContent
        className="max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:h-auto max-md:max-h-[85dvh] max-md:w-full max-md:max-w-none max-md:rounded-t-2xl max-md:pt-0 max-md:data-[state=open]:slide-in-from-bottom max-md:data-[state=closed]:slide-out-to-bottom max-md:[--tw-enter-translate-x:0] max-md:[--tw-exit-translate-x:0]"
      >
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Choose filters, then apply them to the grounds list.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <FilterGroup title="Sport">
            {SPORTS.map((s) => (
              <SheetOption
                key={s}
                label={SPORT_META[s].label}
                selected={draft.sport === s}
                onToggle={() => toggle("sport", s)}
              />
            ))}
          </FilterGroup>

          <FilterGroup title="Format">
            <div className="grid grid-cols-3 gap-1.5">
              {FORMATS.map((f) => {
                const selected = draft.format === f;
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggle("format", f)}
                    className={cn(
                      "min-h-11 rounded-full border px-2 py-1 text-center text-xs",
                      selected ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/40",
                    )}
                  >
                    {f === "net" ? "Net" : f === "court" ? "Court" : FORMAT_LABEL[f]}
                  </button>
                );
              })}
            </div>
          </FilterGroup>

          <FilterGroup title="Surface">
            {SURFACES.map((s) => (
              <SheetOption
                key={s}
                label={SURFACE_LABEL[s]}
                selected={draft.surface === s}
                onToggle={() => toggle("surface", s)}
              />
            ))}
          </FilterGroup>
        </SheetBody>
        <SheetFooter>
          <Button type="button" onClick={() => apply(draft)} className="w-full">
            Apply filters
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => apply(EMPTY_DRAFT)}
            className="w-full"
          >
            Clear all filters
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 first:mt-0">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <div className="space-y-1.5 text-sm">{children}</div>
    </div>
  );
}

function SheetOption({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className="flex min-h-11 w-full items-center gap-2 text-left hover:text-primary"
    >
      <span
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
          selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
        )}
      >
        {selected && <Check className="h-3 w-3" />}
      </span>
      {label}
    </button>
  );
}
