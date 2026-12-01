import { fromMinorUnits } from "@/lib/ground-format";
import type { Ground } from "@/types/api";
import type { ApiPublicGround, GroundFormat, Sport, Surface } from "@/types/ground";
import type { PublicSlot } from "@/types/slot";
import { turfPortalApiPrefix, turfPortalPath } from "@/lib/turf-portal-path";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";

// Server-side reads of turf-api's public grounds for the customer portal.
// Server code can't use the relative /api/v1 proxy path, so it calls turf-api directly.

const API_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:4000";
const CATALOG_CACHE = { revalidate: 60 };
const SEARCH_SLOTS_CACHE = { revalidate: 15 };

function toPortalGround(g: ApiPublicGround): Ground {
  return {
    id: g.id,
    name: g.name,
    description: g.description,
    rules: g.rules,
    address: g.address,
    hourlyRate: fromMinorUnits(g.hourlyPrice),
    openHour: g.openingHour,
    closeHour: g.closingHour,
    sport: g.sport,
    format: g.format ?? undefined,
    surface: g.surface ?? undefined,
    dimensions: g.dimensions ?? undefined,
    capacity: g.capacity ?? undefined,
    amenities: g.amenities,
    availableDays: g.availableDays,
    customDays: g.customDays,
    peakRate: g.peakPrice === null ? undefined : fromMinorUnits(g.peakPrice),
    peakRanges: g.peakRanges,
    slotDurationMinutes: g.slotDurationMinutes,
    images: g.photos,
  };
}

export interface GroundFilters {
  sport?: Sport;
  format?: GroundFormat;
  surface?: Surface;
}

const getCachedGrounds = cache(unstable_cache(async (query: string, slug?: string): Promise<Ground[] | null> => {
  const res = await fetch(`${API_TARGET}/api/v1${turfPortalApiPrefix(slug)}/grounds?${query}`, { cache: "no-store" });
  if (slug && res.status === 404) return null;
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error ?? "Failed to load grounds");
  return (json.data.data as ApiPublicGround[]).map(toPortalGround);
}, [API_TARGET, "portal-grounds"], CATALOG_CACHE));

/**
 * Grounds visible on the portal, sorted by name, optionally filtered.
 * Returns [] if turf-api can't be reached, so pages still render.
 */
export async function listPublicGrounds(filters: GroundFilters = {}, slug?: string): Promise<Ground[]> {
  const query = new URLSearchParams({ limit: "100" });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  query.sort();
  try {
    const grounds = await getCachedGrounds(query.toString(), slug);
    if (!grounds) notFound();
    return grounds;
  } catch (err) {
    if (slug) throw err;
    console.error("Failed to load grounds from turf-api", err);
    return [];
  }
}

export interface GroundsLoadResult {
  grounds: Ground[];
  /** True when turf-api couldn't be reached — not the same as "no grounds". */
  failed: boolean;
}

/**
 * Same read as listPublicGrounds, but reports failure instead of swallowing
 * it as an empty list, so pages can show a "couldn't load, try again" state.
 */
export async function listPublicGroundsWithStatus(filters: GroundFilters = {}, slug?: string): Promise<GroundsLoadResult> {
  const query = new URLSearchParams({ limit: "100" });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  query.sort();
  try {
    const grounds = await getCachedGrounds(query.toString(), slug);
    if (!grounds) notFound();
    return { grounds, failed: false };
  } catch (err) {
    if (slug) throw err;
    console.error("Failed to load grounds from turf-api", err);
    return { grounds: [], failed: true };
  }
}

/**
 * Where "Book now" goes: straight to the ground's slots when the venue has just one, else the list.
 * Linking there directly avoids /grounds' loading screen flashing before its redirect.
 */
export async function bookingHref(slug?: string): Promise<string> {
  const grounds = await listPublicGrounds({}, slug);
  return turfPortalPath(slug, grounds.length === 1 ? `/grounds/${grounds[0].id}` : "/grounds");
}

async function fetchPublicGround(id: string, slug?: string): Promise<Ground | null> {
  const res = await fetch(`${API_TARGET}/api/v1${turfPortalApiPrefix(slug)}/grounds/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  // 400 = not a valid id, 404 = missing or inactive.
  if (res.status === 404 || res.status === 400) return null;
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error ?? "Failed to load ground");
  return toPortalGround(json.data);
}

const getCachedGround = cache(unstable_cache(fetchPublicGround, [API_TARGET, "portal-ground"], CATALOG_CACHE));

/** One active ground, or null when it doesn't exist or is inactive. Checkout reads it live. */
export function getPublicGround(id: string, slug?: string, { fresh = false } = {}): Promise<Ground | null> {
  return (fresh ? fetchPublicGround : getCachedGround)(id, slug);
}

async function fetchPublicSlots(groundId: string, date: string, slug?: string): Promise<PublicSlot[]> {
  const query = new URLSearchParams({ date });
  const res = await fetch(`${API_TARGET}/api/v1${turfPortalApiPrefix(slug)}/grounds/${encodeURIComponent(groundId)}/slots?${query}`, {
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error ?? "Failed to load slots");
  return json.data;
}

const getCachedSearchSlots = cache(unstable_cache(
  fetchPublicSlots,
  [API_TARGET, "portal-search-slots"],
  SEARCH_SLOTS_CACHE,
));

/** Cache search results briefly and read live at checkout. Null means the API could not load the slots. */
export async function getPublicSlots(groundId: string, date: string, slug?: string, { forSearch = false } = {}): Promise<PublicSlot[] | null> {
  try {
    return await (forSearch ? getCachedSearchSlots : fetchPublicSlots)(groundId, date, slug);
  } catch (err) {
    console.error("Failed to load slots from turf-api", err);
    return null;
  }
}
