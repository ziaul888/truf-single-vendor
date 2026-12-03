"use client";

import { FilterResults } from "@/components/features/filter-results";
import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { useState, useMemo, useRef } from "react";
import Link from "next/link";
import { AdminFilterMenu, filterSelectionLabel, namedOptions } from "@/components/features/admin-filter-menu";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MonthGrid }  from "@/components/features/booking-calendar/month-grid";
import { WeekGrid }   from "@/components/features/booking-calendar/week-grid";
import { DayPanel }   from "@/components/features/booking-calendar/day-panel";
import { StatCard } from "@/components/features/dashboard/stat-card";
import type { CalendarSlot, CalendarGround } from "@/types";
import type { CalendarApiSlot } from "@/types/slot";
import { useSlotCalendar } from "@/hooks/useSlots";
import { hasGroundChoice, useGrounds } from "@/hooks/useGrounds";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { useMe } from "@/hooks/useMe";
import { fromMinorUnits } from "@/lib/ground-format";
import { addDays, slotEndTime, slotStartTime, venueToday } from "@/lib/slot-format";
import {
  ChevronLeft, ChevronRight, List, CalendarDays,
  CheckCircle2, CalendarClock, Ban, Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

type View = "month" | "week" | "day";

const MONTH_NAMES = ["January","February","March","April","May","June",
  "July","August","September","October","November","December"];

const GROUND_COLORS: CalendarGround["color"][] = ["emerald", "sky", "violet", "rose"];

const pad = (n: number) => String(n).padStart(2, "0");

function formatNavLabel(view: View, date: Date) {
  if (view === "month") return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
  if (view === "week") {
    const dow = (date.getDay() + 6) % 7;
    const mon = new Date(date); mon.setDate(date.getDate() - dow);
    const sun = new Date(mon);  sun.setDate(mon.getDate() + 6);
    const monStr = mon.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const sunStr = sun.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${monStr} – ${sunStr}`;
  }
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

/** turf-api's calendar slot → the grid's shape. A booked slot with an advance but a balance due shows as "partial". */
function toCalendarSlot(s: CalendarApiSlot): CalendarSlot {
  const amount = s.amount ?? 0;
  const paid = s.advancePaid ?? 0;
  const partial = s.status === "booked" && paid > 0 && paid < amount;
  return {
    id: s.id, groundId: s.groundId, groundName: s.groundName, date: s.date,
    startTime: slotStartTime(s), endTime: slotEndTime(s),
    status: partial ? "partial" : s.status,
    note: s.note,
    bookingId: s.bookingId,
    customerName: s.customerName,
    customerPhone: s.customerPhone,
    amount: s.amount === undefined ? undefined : fromMinorUnits(s.amount),
    advancePaid: s.advancePaid === undefined ? undefined : fromMinorUnits(s.advancePaid),
  };
}

function navigate(view: View, date: Date, dir: 1 | -1): Date {
  const d = new Date(date);
  if (view === "month") d.setMonth(d.getMonth() + dir);
  else if (view === "week") d.setDate(d.getDate() + dir * 7);
  else d.setDate(d.getDate() + dir);
  return d;
}

export default function CalendarPage() {
  const audience = useDashboardAudience();
  const { data: me } = useMe(audience);
  const todayStr = venueToday(0, me && "tenant" in me ? me.tenant.timezone : undefined);
  const today = new Date(todayStr + "T00:00:00");
  const [view,         setView]         = useState<View>("month");
  const [currentDate,  setCurrentDate]  = useState(today);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [groundFilter, setGroundFilter] = useState("all");
  const dayPanelRef = useRef<HTMLDivElement>(null);

  // Below lg the day's bookings sit under the grid, so a tap on a day scrolls to them.
  function selectDate(date: string) {
    setSelectedDate(date);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => dayPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  const year  = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  // The month plus a week either side, so the grid's spill-over days and week view are covered (API max 62 days).
  const monthStart = `${year}-${pad(month)}-01`;
  const monthEnd   = addDays(`${month === 12 ? year + 1 : year}-${pad(month === 12 ? 1 : month + 1)}-01`, -1);
  const { data, isLoading, isError, isFetching, refetch } = useSlotCalendar({
    from: addDays(monthStart, -7),
    to: addDays(monthEnd, 7),
    groundId: groundFilter === "all" ? undefined : groundFilter,
  });
  const { data: groundList } = useGrounds();

  const slots: CalendarSlot[] = useMemo(() => (data?.slots ?? []).map(toCalendarSlot), [data]);
  const grounds: CalendarGround[] = useMemo(() => (groundList ?? []).map((g, i) => ({
    id: g.id, name: g.name, type: g.sport, color: GROUND_COLORS[i % GROUND_COLORS.length],
  })), [groundList]);

  // Slots that exist each day (already filtered to the chosen ground by the API).
  const totalsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of data?.totals ?? []) map.set(t.date, (map.get(t.date) ?? 0) + t.totalSlots);
    return map;
  }, [data]);
  const totalSlotsFor = (date: string) => totalsByDate.get(date) ?? 0;

  // Stats — relative to today
  const todaySlots    = slots.filter((s) => s.date === todayStr);
  // Booked today counts partly paid bookings too; held slots aren't bookings yet.
  const bookedToday   = todaySlots.filter((s) => s.status === "booked" || s.status === "partial").length;
  const occupiedToday = todaySlots.length;
  const availToday    = Math.max(0, totalSlotsFor(todayStr) - occupiedToday);
  // Month cards count only this month's dates (the loaded range also has a week either side).
  const monthSlots    = slots.filter((s) => s.date >= monthStart && s.date <= monthEnd);
  const blockedMonth  = monthSlots.filter((s) => s.status === "blocked").length;
  // Booked slots with an advance paid and a balance still due.
  const partialAll    = monthSlots.filter((s) => s.status === "partial").length;

  const stats = useMemo(() => [
    { label: "Booked Today",     value: bookedToday,  icon: CheckCircle2,  ring: "ring-green-500/20",  bg: "bg-green-100  dark:bg-green-900/30",  text: "text-green-700  dark:text-green-300" },
    { label: "Available Today",  value: availToday,   icon: CalendarClock, ring: "ring-blue-500/20",   bg: "bg-blue-100   dark:bg-blue-900/30",   text: "text-blue-700   dark:text-blue-300"  },
    { label: "Blocked (month)",  value: blockedMonth, icon: Ban,           ring: "ring-gray-500/20",   bg: "bg-gray-100   dark:bg-gray-800",      text: "text-gray-600   dark:text-gray-400"  },
    { label: "Partial Payment (month)", value: partialAll,   icon: Wallet,        ring: "ring-amber-500/20",  bg: "bg-amber-100  dark:bg-amber-900/30",  text: "text-amber-700  dark:text-amber-300" },
  ], [bookedToday, availToday, blockedMonth, partialAll]);

  return (
    <div className="space-y-5">
      <DashboardPageHeader title="Booking Calendar" description="See bookings and slot availability for your grounds.">
        <Button variant="outline" asChild>
          <Link href="/dashboard/bookings"><List /> List view</Link>
        </Button>
      </DashboardPageHeader>

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
          <p>Couldn’t load the calendar.</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Try again</Button>
        </div>
      )}

      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Navigation */}
        <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 md:w-auto md:min-w-64">
          <Button variant="outline" size="icon" className="h-9 w-9" aria-label={`Previous ${view}`} onClick={() => setCurrentDate(navigate(view, currentDate, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <button
            type="button"
            aria-label={`Go to today, ${formatNavLabel(view, currentDate)}`}
            className="no-press min-h-11 rounded-md text-center text-sm font-semibold transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-ring lg:min-h-9"
            onClick={() => setCurrentDate(today)}
          >
            {formatNavLabel(view, currentDate)}
          </button>
          <Button variant="outline" size="icon" className="h-9 w-9" aria-label={`Next ${view}`} onClick={() => setCurrentDate(navigate(view, currentDate, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* View switcher */}
        <div role="group" aria-label="Calendar view" className="grid min-w-0 flex-1 grid-cols-3 gap-1 rounded-lg border p-1 md:flex-none">
          {(["month", "week", "day"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "no-press min-h-11 rounded-md px-2 py-1.5 text-sm font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-ring lg:min-h-8",
                view === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
              )}
            >
              {v}
            </button>
          ))}
        </div>

        {hasGroundChoice(groundList) && (
          <AdminFilterMenu
            values={{ ground: groundFilter }}
            fields={[{ key: "ground", label: "Grounds", options: namedOptions(groundList) }]}
            onApply={({ ground }) => setGroundFilter(ground)}
          >
            <Select value={groundFilter} onValueChange={setGroundFilter}>
              <SelectTrigger aria-label="Ground" className="h-11 w-44 lg:h-9">
                <SelectValue placeholder="All grounds">{filterSelectionLabel(groundFilter)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grounds</SelectItem>
                {grounds.map((g) => (
                  <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </AdminFilterMenu>
        )}
      </div>

      <FilterResults updating={isFetching} className="space-y-5">
        {/* Stats row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, text }) => (
            <StatCard key={label} title={label} value={String(value)} icon={Icon} valueClassName={text} loading={isLoading} />
          ))}
        </div>

        {/* Calendar body */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          {/* Main grid */}
          <div className="flex-1 min-w-0">
            {isLoading ? (
              <div className="h-[520px] animate-pulse rounded-xl bg-muted" />
            ) : view === "month" ? (
              <MonthGrid
                slots={slots}
                selectedDate={selectedDate}
                currentMonth={currentDate}
                totalSlotsFor={totalSlotsFor}
                onSelectDate={selectDate}
              />
            ) : view === "week" ? (
              <WeekGrid
                slots={slots}
                selectedDate={selectedDate}
                currentWeekDate={currentDate}
                onSelectDate={(d) => { selectDate(d); setCurrentDate(new Date(d + "T00:00:00")); }}
              />
            ) : (
              /* Day view — reuse DayPanel full-width */
              <div className="rounded-xl border bg-card p-5">
                <div className="flex items-center gap-3 mb-5 pb-4 border-b">
                  <CalendarDays className="h-5 w-5 text-primary" />
                  <div>
                    <h2 className="font-semibold text-base">
                      {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                    </h2>
                    <p className="text-sm text-muted-foreground">All slot activity for this day</p>
                  </div>
                </div>
                <DayPanel
                  slots={slots}
                  selectedDate={selectedDate}
                  grounds={grounds}
                  groundFilter={groundFilter}
                  totalSlotsFor={totalSlotsFor}
                  onGroundFilter={setGroundFilter}
                />
              </div>
            )}
          </div>

          {/* Right sidebar (under the grid below lg) — hidden on day view */}
          {view !== "day" && (
            <div ref={dayPanelRef} className="flex shrink-0 scroll-mt-4 flex-col gap-0 lg:w-64 xl:w-72">
              <DayPanel
                slots={slots}
                selectedDate={selectedDate}
                grounds={grounds}
                groundFilter={groundFilter}
                totalSlotsFor={totalSlotsFor}
                onGroundFilter={(id) => { setGroundFilter(id); }}
              />
            </div>
          )}
        </div>
      </FilterResults>
    </div>
  );
}
