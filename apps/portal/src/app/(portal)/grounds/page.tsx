import { PortalLink as Link } from "@/components/portal/turf-portal-scope";
import { turfPortalPath } from "@/lib/turf-portal-path";
import { FallbackImage } from "@/components/fallback-image";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPublicSlots, listPublicGroundsWithStatus } from "@/services/portal-grounds";
import { getPublicVenue } from "@/services/website-settings";
import { getTurfPortalSlug } from "@/services/turf-portal-request";
import { socialMetadata } from "@/lib/seo";
import { venueToday } from "@/lib/slot-format";
import {
  parseGroundsQuery,
  sortGrounds,
  type GroundsQuery,
} from "@/components/portal/grounds-query";
import { GroundsFilterSidebar } from "@/components/portal/grounds-filter-sidebar";
import { GroundsSortSelect } from "@/components/portal/grounds-sort-select";
import { FormatBadge } from "@/components/portal/format-badge";
import { GroundsDateBar } from "@/components/portal/grounds-date-bar";
import { GroundFreeSlots, GroundSearchSelection } from "@/components/portal/ground-free-slots";
import type { PublicSlot } from "@/types/slot";

export async function generateMetadata(): Promise<Metadata> {
  const slug = await getTurfPortalSlug();
  const { name } = await getPublicVenue(slug);
  const description = `Browse the grounds at ${name} and book an hourly slot.`;
  return { title: "Our grounds", description, ...socialMetadata({ title: `Our grounds · ${name}`, description, siteName: name }) };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function GroundsPage({ searchParams }: { searchParams: SearchParams }) {
  const slug = await getTurfPortalSlug();
  const query = parseGroundsQuery(await searchParams);
  // A venue with one ground has nothing to choose from: go straight to its slots (keeping the date).
  // A failed load is not an empty venue: show a retry state instead of "no grounds".
  const allResult = await listPublicGroundsWithStatus({}, slug);
  if (allResult.failed) return <GroundsLoadError />;
  const all = allResult.grounds;
  if (all.length === 1) redirect(turfPortalPath(slug, `/grounds/${all[0].id}${query.date ? `?date=${query.date}` : ""}`));
  const { sport, format, surface } = query;
  const filtered = Boolean(sport || format || surface);
  const [listResult, venue] = await Promise.all([
    filtered ? listPublicGroundsWithStatus({ sport, format, surface }, slug) : allResult,
    getPublicVenue(slug),
  ]);
  if (listResult.failed) return <GroundsLoadError />;
  const sorted = sortGrounds(listResult.grounds, query.sort);
  const today = venueToday(0, venue.locale.timezone);
  const date = query.date ?? today;
  const freeByGround = await freeSlotsFor(sorted.map((g) => g.id), date, slug);
  // Grounds with free slots come first while preserving the chosen sort within each group.
  const hasFree = (id: string) => (freeByGround[id] ?? []).length > 0;
  const grounds = sorted.sort((a, b) => Number(hasFree(b.id)) - Number(hasFree(a.id)));

  return (
    <div className="portal-safe-x mx-auto grid max-w-7xl grid-cols-1 gap-4 py-4 sm:gap-8 sm:px-6 sm:py-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8">
      {/* Phones get the filter icon inside the date bar; from md the panel sits in its own column. */}
      <GroundsFilterSidebar query={query} layout="panel" />
      <div className="min-w-0">
        <h1 className="mb-3 text-2xl font-extrabold tracking-tight md:sr-only">Grounds</h1>
        <GroundsDateBar query={query} slug={slug} today={today} filters={<GroundsFilterSidebar query={query} layout="menu" />} />
        <div className="mt-4">
          <ResultsHeader count={grounds.length} query={query} venueName={venue.name} />
        </div>
        <GroundSearchSelection
          key={JSON.stringify([date, sport, format, surface])}
          date={date}
          freeByGround={freeByGround}
          className="mt-3 grid gap-3 sm:mt-4 sm:gap-5"
        >
          {grounds.length === 0 && (
            <p className="text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm md:col-span-2">
              {filtered
                ? "No grounds match these filters."
                : "No grounds are open for booking right now."}
            </p>
          )}
          {grounds.map((g) => (
            <article
              key={g.id}
              className="group overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary/40"
            >
              <div className="flex">
                <div className="relative w-20 shrink-0 sm:w-32">
                  {g.images?.[0] ? (
                    <FallbackImage
                      src={g.images[0]}
                      alt={g.name}
                      fill
                      sizes="128px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="from-primary/80 to-primary/40 h-full w-full bg-linear-to-br" />
                  )}
                  {g.format && (
                    <FormatBadge format={g.format} className="absolute top-2 left-2 text-[10px]" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
                  <h2 className="wrap-anywhere font-bold">{g.name}</h2>
                  <p className="text-muted-foreground mt-0.5 text-xs capitalize">
                    {[g.sport, g.surface?.replace("-", " ")].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-muted-foreground mt-1 text-[11px]">
                    {g.amenities?.length
                      ? g.amenities.slice(0, 2).join(" · ")
                      : `Open ${String(g.openHour).padStart(2, "0")}:00–${String(g.closeHour).padStart(2, "0")}:00`}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    <p className="font-bold">
                      ৳{g.hourlyRate.toLocaleString()}
                      <span className="text-muted-foreground text-xs font-normal">/hr</span>
                    </p>
                    <Link
                      href={`/grounds/${g.id}${query.date ? `?date=${date}` : ""}`}
                      data-football-kick
                      className="inline-flex min-h-11 items-center rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                    >
                      View ground
                    </Link>
                  </div>
                </div>
              </div>
              <div className="border-t p-3 sm:p-4">
                <GroundFreeSlots groundId={g.id} />
              </div>
            </article>
          ))}
        </GroundSearchSelection>
      </div>
    </div>
  );
}

function ResultsHeader({ count, query, venueName }: { count: number; query: GroundsQuery; venueName: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-muted-foreground text-sm">
        Showing{" "}
        <strong className="text-foreground">
          {count} {count === 1 ? "ground" : "grounds"}
        </strong>{" "}
        at {venueName}
      </p>
      <GroundsSortSelect query={query} />
    </div>
  );
}

/** Each ground's available slots on one day, fetched in parallel. null per ground = that load failed, not "no slots". */
async function freeSlotsFor(groundIds: string[], date: string, slug?: string): Promise<Record<string, PublicSlot[] | null>> {
  const entries = await Promise.all(groundIds.map(async (id) => {
    const slots = await getPublicSlots(id, date, slug, { forSearch: true });
    return [id, slots === null ? null : slots.filter((slot) => slot.available)] as const;
  }));
  return Object.fromEntries(entries);
}

/** Shown when turf-api can't be reached — deliberately different from the "no grounds" empty state. */
function GroundsLoadError() {
  return (
    <div className="portal-safe-x mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="mb-3 text-2xl font-extrabold tracking-tight">Grounds</h1>
      <div className="rounded-xl border bg-card p-6 text-center sm:p-10">
        <p role="alert" className="font-semibold">Couldn’t load grounds</p>
        <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
        <Link
          href="/grounds"
          className="mt-4 inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          Try again
        </Link>
      </div>
    </div>
  );
}
