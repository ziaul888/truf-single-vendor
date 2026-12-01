"use client";

import { useState } from "react";
import Link from "next/link";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { useMe } from "@/hooks/useMe";
import { useGeneratePreview, useGenerateSlots } from "@/hooks/useSlots";
import { useGrounds } from "@/hooks/useGrounds";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toApiFailure } from "@/lib/api-error";
import { addDays, durationLabel, venueToday } from "@/lib/slot-format";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { toast } from "sonner";
import { Zap } from "lucide-react";

interface Props { onSuccess?: () => void; compact?: boolean }

// Hours, slot length and prices always come from the ground; existing slots are never overwritten.
export function GenerateSlotsForm({ onSuccess, compact }: Props) {
  const { data: me } = useMe(useDashboardAudience());
  const today = venueToday(0, me && "tenant" in me ? me.tenant.timezone : undefined);
  const [groundId, setGroundId] = useState("all");
  const [fromDate, setFromDate] = useState(today);
  const [toDate,   setToDate]   = useState(() => addDays(today, 6));

  const { data: grounds } = useGrounds();
  const activeGrounds = grounds?.filter((g) => g.isActive) ?? [];
  const ground = activeGrounds.find((g) => g.id === groundId);

  // Debounce a string so typing a date doesn't send a preview per keystroke.
  const [dGround, dFrom, dTo] = useDebouncedValue(`${groundId}|${fromDate}|${toDate}`).split("|");
  const body = { groundId: dGround, fromDate: dFrom, toDate: dTo };
  const preview  = useGeneratePreview(body, Boolean(body.fromDate && body.toDate));
  const generate = useGenerateSlots();
  const previewMatches = dGround === groundId && dFrom === fromDate && dTo === toDate;
  const previewError = preview.isError ? toApiFailure(preview.error).error : null;
  const result = !previewMatches || preview.isError || preview.isPlaceholderData ? undefined : preview.data;
  const newSlots = result?.generated ?? 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newSlots || generate.isPending) return;
    generate.mutate(
      { groundId, fromDate, toDate },
      {
        onSuccess: (res) => {
          toast.success(`Generated ${res.generated} slots (${res.skipped} already existed)`);
          onSuccess?.();
        },
        onError: (err) => toast.error(toApiFailure(err).error),
      }
    );
  }

  return (
    // In the sheet on phones the card's own border and padding would double the sheet's.
    <Card className={cn(compact && "max-md:border-0 max-md:bg-transparent max-md:shadow-none")}>
      {!compact && (
        <CardHeader className="pb-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Generate slots</p>
          <CardTitle className="text-base mt-0.5">Auto-generate time slots</CardTitle>
        </CardHeader>
      )}
      <CardContent className={cn("space-y-4", compact && "pt-4 max-md:p-0")}>
        {grounds && activeGrounds.length === 0 && (
          <p className="text-muted-foreground text-sm">
            Add or activate a ground in <Link href="/dashboard/grounds" className="text-primary underline">Grounds</Link> to generate slots.
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Ground <span className="text-destructive">*</span></Label>
            <Select value={groundId} onValueChange={setGroundId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All active grounds</SelectItem>
                {activeGrounds.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              {ground
                ? `${ground.openingTime}–${ground.closingTime}, ${durationLabel(ground.slotDurationMinutes)} slots. Hours, slot length and prices come from the ground.`
                : "Each ground uses its own hours, slot length and prices."}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>From date <span className="text-destructive">*</span></Label>
              <Input type="date" min={today} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>To date <span className="text-destructive">*</span></Label>
              <Input type="date" min={fromDate} value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Up to 90 days, starting today or later. Slots that already exist are kept as they are.
          </p>

          {/* Generation preview — counted by turf-api without saving anything */}
          <div className="rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 p-4 space-y-2 text-sm">
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">Generation preview</p>
            {previewError ? (
              <p className="text-destructive">{previewError}</p>
            ) : (
              [
                ["Ground",           ground?.name ?? "All active grounds"],
                ["Date range",       `${fromDate} – ${toDate}${result ? ` (${result.days} day${result.days !== 1 ? "s" : ""})` : ""}`],
                ["Slots per day",    result?.slotsPerDay ?? "—"],
                ["Already exist",    result?.skipped ?? "—"],
                ["New slots",        result?.generated ?? "—"],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between gap-3">
                  <span className="text-emerald-700 dark:text-emerald-400">{k}</span>
                  <span className={cn("text-right font-semibold", k === "New slots" ? "text-emerald-600 dark:text-emerald-300" : "text-emerald-800 dark:text-emerald-200")}>{v}</span>
                </div>
              ))
            )}
          </div>

          {/* Pinned to the bottom of the sheet on phones, so it's in reach without scrolling.
              -bottom-4 reaches past the sheet body's padding; the extra bottom padding fills it. */}
          <div className={cn(compact && "max-md:sticky max-md:-bottom-4 max-md:z-10 max-md:bg-background max-md:pt-3 max-md:pb-[calc(1.75rem_+_env(safe-area-inset-bottom))] max-md:[&_[data-slot=button]]:min-h-12")}>
            <Button type="submit" className="w-full" disabled={generate.isPending || !!previewError || newSlots === 0}>
              <Zap className="mr-1.5 h-4 w-4" />
              {generate.isPending ? "Generating…" : newSlots === 0 && result ? "Nothing new to generate" : `Generate ${newSlots} slots`}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
