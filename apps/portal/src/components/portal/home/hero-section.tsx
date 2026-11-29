import { FallbackImage } from "@/components/fallback-image";
import { CircleDot, Grid3x3, Search } from "lucide-react";
import { listPublicGrounds } from "@/services/portal-grounds";
import { addDays, venueHourNow, venueToday } from "@/lib/slot-format";
import { turfPortalPath } from "@/lib/turf-portal-path";
import { cn } from "@/lib/utils";
import { SPORT_META, SPORTS, SURFACE_LABEL } from "@/components/portal/sports";
import { PortalDatePicker } from "@/components/portal/portal-date-picker";
import { HeroMedia } from "./hero-media";
import { PortalSearchForm, PortalSearchSelect } from "@/components/portal/portal-search-form";
import styles from "./home-motion.module.css";
import searchStyles from "./hero-search.module.css";
import type { Ground } from "@/types/api";
import type { WebsiteSettings } from "@/validations/website-settings";

/**
 * On phones, put availability search ahead of the venue media.
 * Wider screens show the same form over the hero photo.
 */
export async function HeroSection({ hero, venueName, slug, timezone }: {
  hero: WebsiteSettings["hero"]; venueName: string; slug?: string; timezone?: string;
}) {
  const grounds = await listPublicGrounds({}, slug);
  const single = grounds.length === 1 ? grounds[0] : null;

  return (
    <section className="relative flex flex-col md:h-112 md:justify-end md:overflow-hidden">
      <div className="relative order-last h-28 overflow-hidden bg-sidebar md:absolute md:inset-0 md:h-auto">
        <FallbackImage
          src={hero.imageUrl}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <HeroMedia videoUrl={hero.videoUrl} posterUrl={hero.imageUrl} />
        {/* Light at the top so the photo shows, darker at the bottom behind the card */}
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-sidebar/10 to-sidebar/70" />
        <OpenNow grounds={grounds} timezone={timezone} />
      </div>
      <div className={cn("portal-safe-x relative w-full py-4 md:px-6 md:pb-10 lg:px-8", styles.bookingCard)}>
        <BookingCard grounds={grounds} single={single} venueName={venueName} slug={slug} timezone={timezone} />
      </div>
    </section>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** A glass pill on the photo: is the venue taking bookings right now (venue time), and until when. */
function OpenNow({ grounds, timezone }: { grounds: Ground[]; timezone?: string }) {
  if (grounds.length === 0) return null;
  const opens = Math.min(...grounds.map((g) => g.openHour));
  const closes = Math.max(...grounds.map((g) => g.closeHour));
  const now = venueHourNow(timezone);
  const open = now >= opens && now < closes;
  return (
    <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-card/80 px-3 py-1.5 text-xs font-semibold backdrop-blur-md sm:left-6 sm:top-6 lg:left-8">
      <span className={`h-2 w-2 rounded-full ${open ? "bg-success" : "bg-warning"}`} />
      {open ? `Open now · until ${pad(closes)}:00` : `Closed now · opens ${pad(opens)}:00`}
    </span>
  );
}

function cardSummary(grounds: Ground[], single: Ground | null, venueName: string) {
  if (single) {
    const kind = [single.sport && SPORT_META[single.sport].label, single.surface && SURFACE_LABEL[single.surface]];
    const hours = `${pad(single.openHour)}:00–${pad(single.closeHour)}:00`;
    return { title: single.name, subtitle: [...kind, hours].filter(Boolean).join(" · "), price: `৳${single.hourlyRate.toLocaleString()}`, from: false };
  }
  if (grounds.length === 0) return { title: venueName, subtitle: "", price: "", from: false };
  const sports = new Set(grounds.map((g) => g.sport)).size;
  return {
    title: venueName,
    subtitle: `${grounds.length} grounds · ${sports} ${sports === 1 ? "sport" : "sports"}`,
    price: `৳${Math.min(...grounds.map((g) => g.hourlyRate)).toLocaleString()}`,
    from: true,
  };
}

/**
 * Opens /grounds with every matching ground's free slots for that day. With one ground, sport and
 * size would filter nothing, so it asks only for the date. Dates stop at the 7 days the slot picker shows.
 */
function BookingCard({ grounds, single, venueName, slug, timezone }: {
  grounds: Ground[]; single: Ground | null; venueName: string; slug?: string; timezone?: string;
}) {
  const today = venueToday(0, timezone);
  const { title, subtitle, price, from } = cardSummary(grounds, single, venueName);
  return (
    <PortalSearchForm
      restoreOnBack
      action={turfPortalPath(slug, single ? `/grounds/${single.id}` : "/grounds")}
      className={cn(
        "mx-auto max-w-3xl rounded-2xl border bg-card p-4 text-card-foreground md:rounded-3xl md:border-sidebar-foreground/30 md:p-5 md:text-sidebar-foreground md:shadow-2xl md:inset-shadow-[0_1px_0_rgb(255_255_255_/_0.18)]",
        searchStyles.panel,
      )}
    >
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h1>
          {subtitle && <p className="truncate text-xs text-muted-foreground md:text-sidebar-foreground/90">{subtitle}</p>}
        </div>
        {price && (
          <p className="shrink-0 text-right">
            {from && <span className="block text-[11px] text-muted-foreground md:text-sidebar-foreground/90">From</span>}
            <span className="text-xl font-extrabold text-primary">{price}</span>
            <span className="text-xs text-muted-foreground md:text-sidebar-foreground/90">/hr</span>
          </p>
        )}
      </div>

      <div className={cn(
        "grid gap-2 sm:gap-3",
        single ? "grid-cols-1 md:grid-cols-[1fr_auto]" : "grid-cols-2 md:grid-cols-12",
      )}>
        <PortalDatePicker
          label="Booking date"
          caption="Date"
          className={cn("min-h-14 w-full rounded-xl border bg-card px-3 py-2 text-card-foreground", !single && "col-span-2 md:col-span-4")}
          min={today}
          max={addDays(today, 6)}
          defaultValue={today}
        />
        {!single && <SportAndFormat />}
        <FindSlotsButton className={single ? "px-8" : "col-span-2"} />
      </div>
    </PortalSearchForm>
  );
}

function FindSlotsButton({ className }: { className: string }) {
  return (
    <button
      type="submit"
      data-football-kick
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <Search className="size-4" aria-hidden /> Find slots
    </button>
  );
}

function SportAndFormat() {
  return (
    <>
      <Field id="booking-sport" icon={CircleDot} label="Sport">
        <PortalSearchSelect id="booking-sport" name="sport" className="min-h-11 w-full min-w-0 bg-transparent text-base font-medium outline-none md:min-h-0 md:text-sm">
          <option value="">Any sport</option>
          {SPORTS.map((s) => (
            <option key={s} value={s}>{SPORT_META[s].label}</option>
          ))}
        </PortalSearchSelect>
      </Field>
      <Field id="booking-format" icon={Grid3x3} label="Format">
        <PortalSearchSelect id="booking-format" name="format" className="min-h-11 w-full min-w-0 bg-transparent text-base font-medium outline-none md:min-h-0 md:text-sm">
          <option value="">Any size</option>
          <option value="4x4">4×4</option>
          <option value="5x5">5×5</option>
          <option value="6x6">6×6</option>
          <option value="7x7">7×7</option>
          <option value="8x8">8×8</option>
          <option value="9x9">9×9</option>
          <option value="11x11">11×11</option>
        </PortalSearchSelect>
      </Field>
    </>
  );
}

function Field({
  id, icon: Icon, label, children,
}: {
  id: string; icon: typeof CircleDot; label: string; children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl border bg-card px-3 py-2 text-card-foreground focus-within:ring-2 focus-within:ring-ring md:col-span-3">
      <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</label>
      <div className="mt-0.5 flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        {children}
      </div>
    </div>
  );
}
