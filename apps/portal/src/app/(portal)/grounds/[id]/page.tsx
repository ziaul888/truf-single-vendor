import { PortalLink as Link } from "@/components/portal/turf-portal-scope";
import { turfPortalPath } from "@/lib/turf-portal-path";
import { FallbackImage } from "@/components/fallback-image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChevronRight, ImageOff, MapPin } from "lucide-react";
import { SlotPicker } from "@/components/portal/slot-picker";
import { ShareButton } from "@/components/portal/share-button";
import { FormatBadge } from "@/components/portal/format-badge";
import { FORMAT_LABEL } from "@/lib/portal-stub-data";
import { getPublicGround, listPublicGrounds } from "@/services/portal-grounds";
import { getPublicVenue } from "@/services/website-settings";
import { getTurfPortalSlug } from "@/services/turf-portal-request";
import { JsonLd } from "@/components/json-ld";
import { siteUrl } from "@/lib/site-url";
import { socialMetadata } from "@/lib/seo";
import { GroundLocation } from "@/components/portal/ground-location";
import { GroundRules } from "@/components/portal/ground-rules";
import { directionsUrl } from "@/lib/maps";
import { cn } from "@/lib/utils";
import { durationLabel } from "@/lib/slot-format";
import type { Ground } from "@/types/api";
import { GroundDetailFrame } from "@/components/portal/ground-detail-frame";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const [{ id }, slug] = await Promise.all([params, getTurfPortalSlug()]);
  const [ground, venue] = await Promise.all([getPublicGround(id, slug).catch(() => null), getPublicVenue(slug)]);
  if (!ground) return { title: "Ground" };
  const title = ground.format ? `${ground.name} · ${FORMAT_LABEL[ground.format]}` : ground.name;
  const description = ground.description?.trim() || `Book ${ground.name} at ${venue.name} by the hour. See live availability and reserve in a few taps.`;
  return {
    title, description,
    ...(slug && { alternates: { canonical: turfPortalPath(slug, `/grounds/${id}`) } }),
    ...socialMetadata({ title: `${title} · ${venue.name}`, description, siteName: venue.name }),
  };
}

export default async function GroundDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const [{ id }, { date }, slug] = await Promise.all([params, searchParams, getTurfPortalSlug()]);
  const [ground, venue, grounds] = await Promise.all([getPublicGround(id, slug), getPublicVenue(slug), listPublicGrounds({}, slug)]);
  if (!ground) notFound();
  // The ground's own address (set in the dashboard), else the venue's.
  const location = ground.address?.trim() || venue.address.trim();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsActivityLocation",
          name: ground.name,
          description: ground.description?.trim() || undefined,
          url: `${siteUrl().origin}${turfPortalPath(slug, `/grounds/${ground.id}`)}`,
          image: `${siteUrl().origin}/app-icon?size=512`,
          telephone: venue.phone || undefined,
          address: location ? { "@type": "PostalAddress", streetAddress: location } : undefined,
          priceRange: `৳${ground.hourlyRate}/hour`,
          isPartOf: { "@type": "SportsActivityLocation", name: venue.name },
        }}
      />
      <GroundDetailFrame
        breadcrumb={<Breadcrumb name={ground.name} single={grounds.length === 1} />}
        gallery={ground.images?.length ? <Gallery images={ground.images} name={ground.name} /> : undefined}
        heading={<Header ground={ground} location={location} overPhoto={!!ground.images?.length} />}
        picker={<SlotPicker ground={ground} initialDate={typeof date === "string" ? date : undefined} />}
        details={(
          <>
            <About ground={ground} />
            <GroundRules rules={ground.rules} className="mt-4 border-b pb-5 sm:mt-6 sm:pb-8" />
            <Specs ground={ground} />
            <GroundLocation groundAddress={ground.address} venueAddress={venue.address} />
          </>
        )}
      />
    </>
  );
}

/** With a single ground, "Our grounds" would only lead back here, so it is left out. */
function Breadcrumb({ name, single }: { name: string; single: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
      <Link href="/" className="inline-flex items-center hover:text-foreground max-md:min-h-11">Home</Link>
      <ChevronRight aria-hidden className="size-3" />
      {!single && (
        <>
          <Link href="/grounds" className="inline-flex items-center hover:text-foreground max-md:min-h-11">Our grounds</Link>
          <ChevronRight aria-hidden className="size-3" />
        </>
      )}
      <span className="min-w-0 wrap-anywhere font-medium text-foreground" aria-current="page">{name}</span>
    </nav>
  );
}

function Gallery({ images, name }: { images: string[]; name: string }) {
  const [hero, ...rest] = images;
  if (!hero) return null;
  const thumbnails = rest.slice(0, 4);
  const hasThumbnails = thumbnails.length > 0;
  const twoColumns = thumbnails.length > 2;

  return (
    <div className={cn(
      "grid h-full w-full min-w-0 grid-cols-1 overflow-hidden rounded-2xl bg-muted md:h-80 lg:h-96",
      hasThumbnails && "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-2",
    )}>
      <div className="relative min-w-0">
        <FallbackImage
          src={hero}
          alt={`${name} — main photo`}
          fill
          priority
          sizes={hasThumbnails ? "(min-width: 1280px) 808px, (min-width: 768px) 67vw, 100vw" : "(min-width: 1280px) 1216px, 100vw"}
          className="object-cover"
          fallback={(
            <div className="absolute inset-0 flex justify-center bg-muted pt-8 text-muted-foreground md:items-center md:pt-0" role="img" aria-label="Ground photo unavailable">
              <ImageOff aria-hidden className="h-7 w-7" />
            </div>
          )}
        />
      </div>
      {hasThumbnails && (
        <div className={cn("hidden min-h-0 min-w-0 auto-rows-fr grid-cols-1 gap-2 md:grid", twoColumns && "md:grid-cols-2")}>
          {thumbnails.map((src, index) => {
            const wide = thumbnails.length === 3 && index === 2;
            return (
              <div key={index} className={cn("relative min-h-0 min-w-0", wide && "col-span-2")}>
                <FallbackImage src={src} alt={`${name} — photo ${index + 2}`} fill sizes={twoColumns && !wide ? "(min-width: 1280px) 200px, 17vw" : "(min-width: 1280px) 400px, 33vw"} className="object-cover" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Over a photo on phones the muted greys disappear, so the secondary text switches to the light ramp. */
function Header({ ground, location, overPhoto }: { ground: Ground; location: string; overPhoto: boolean }) {
  const muted = cn("text-muted-foreground", overPhoto && "max-md:text-sidebar-foreground/90");
  return (
    <div className={cn("flex items-start justify-between gap-4", overPhoto && "max-md:text-sidebar-foreground")}>
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2">
          {ground.format && <FormatBadge format={ground.format} size="md" />}
          <span className={cn("text-xs capitalize", muted)}>
            {[ground.sport, ground.surface?.replace("-", " ")].filter(Boolean).join(" · ")}
          </span>
        </div>
        <h1 className="wrap-anywhere text-2xl font-extrabold tracking-tight sm:text-4xl">{ground.name}</h1>
        <p className={cn("mt-1 text-sm", muted)}>
          {ground.dimensions ? `${ground.dimensions} · ` : ""}
          {ground.amenities?.length ? ground.amenities.slice(0, 3).join(" · ") : ground.address}
        </p>
        <p className={cn("mt-3 text-sm", muted)}>
          Open {pad(ground.openHour)}:00 — {pad(ground.closeHour)}:00
        </p>
        {location && (
          <a href={directionsUrl(location)} target="_blank" rel="noopener noreferrer"
            className={cn("mt-1 inline-flex items-center gap-1.5 text-sm hover:text-accent", muted)}>
            <MapPin className="h-4 w-4 text-primary" />
            <span className="underline decoration-dotted underline-offset-2">{location}</span>
          </a>
        )}
      </div>
      <ShareButton
        title={ground.name}
        className={cn("shrink-0", overPhoto && "max-md:border-sidebar-foreground/40 max-md:bg-sidebar/40 max-md:backdrop-blur-md")}
      />
    </div>
  );
}

function About({ ground }: { ground: Ground }) {
  if (!ground.description) return null;
  return (
    <section className="mt-5 border-b pb-5 sm:mt-8 sm:pb-8">
      <h2 className="mb-2 font-bold">About this ground</h2>
      <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{ground.description}</p>
    </section>
  );
}

function Specs({ ground }: { ground: Ground }) {
  // Only specs the ground actually has; turf-api v1 provides hours (and the fixed 1-hour slots).
  const items = [
    { label: "Format", value: ground.format && FORMAT_LABEL[ground.format] },
    { label: "Dimensions", value: ground.dimensions },
    { label: "Surface", value: ground.surface?.replace("-", " ") },
    { label: "Capacity", value: ground.capacity != null ? `${ground.capacity} players` : undefined },
    { label: "Lighting", value: ground.amenities?.find((a) => /light/i.test(a)) },
    { label: "Open hours", value: `${pad(ground.openHour)}:00–${pad(ground.closeHour)}:00` },
    { label: "Slot length", value: durationLabel(ground.slotDurationMinutes ?? 60) },
    { label: "Sport", value: ground.sport },
  ].filter((it): it is { label: string; value: string } => !!it.value);
  return (
    <section className="mt-4 border-b pb-5 sm:mt-6 sm:pb-8">
      <h2 className="mb-3 font-bold">Specifications</h2>
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        {items.map((it) => (
          <div key={it.label} className="rounded-lg bg-muted/40 p-3">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              {it.label}
            </p>
            <p className="mt-0.5 font-bold capitalize">{it.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const pad = (n: number) => n.toString().padStart(2, "0");
