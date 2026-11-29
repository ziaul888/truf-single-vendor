import { cache } from "react";
import { unstable_cache } from "next/cache";
import { notFound, unstable_rethrow } from "next/navigation";
import type { WebsiteSettings } from "../validations/website-settings";
import type { PublicVenue } from "../types/settings";
import { DEFAULT_WEBSITE_SETTINGS, FALLBACK_VENUE } from "../lib/website-defaults";
import { turfPortalApiPrefix } from "../lib/turf-portal-path";

// Server-side read of the portal's website content and venue profile from turf-api.
// Server code can't use the relative /api/v1 proxy path, so it calls turf-api directly.

const API_TARGET = process.env.API_PROXY_TARGET ?? "http://localhost:4000";
const CACHE = { revalidate: 60, tags: ["website"] };

export interface PublicWebsite extends WebsiteSettings {
  venue: PublicVenue;
}

export async function getPublicTurfWebsite(slug: string, signal?: AbortSignal): Promise<PublicWebsite | null> {
  const res = await fetch(`${API_TARGET}/api/v1${turfPortalApiPrefix(slug)}/website`, { cache: "no-store", signal });
  if (res.status === 404) return null;
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error("Couldn’t load this turf website.");
  return json.data;
}

// Cache by slug and retain "unpublished" results so a 404 can replace older public content.
const getCachedTurfWebsite = cache(unstable_cache(
  (slug: string) => getPublicTurfWebsite(slug),
  [API_TARGET, "turf-website"],
  CACHE,
));

/**
 * Public website content and venue profile, revalidated once a minute.
 */
export async function getPublicWebsite(slug?: string): Promise<PublicWebsite> {
  if (slug) {
    const website = await getCachedTurfWebsite(slug);
    if (!website) notFound();
    return website;
  }
  try {
    const res = await fetch(`${API_TARGET}/api/v1/website`, { next: CACHE });
    const json = await res.json();
    if (json.success) return json.data;
    console.error("GET /website failed:", json.error);
  } catch (err) {
    // Let Next's own signals through (e.g. "this page is dynamic"); only fall back on a real failure.
    unstable_rethrow(err);
    console.error("GET /website failed:", err);
  }
  return { ...DEFAULT_WEBSITE_SETTINGS, venue: FALLBACK_VENUE };
}

/** GET /venue: just the public venue profile, for pages that don't need the website content. */
export async function getPublicVenue(slug?: string): Promise<PublicVenue> {
  if (slug) return (await getPublicWebsite(slug)).venue;
  try {
    const res = await fetch(`${API_TARGET}/api/v1/venue`, { next: CACHE });
    const json = await res.json();
    if (json.success) return json.data;
    console.error("GET /venue failed:", json.error);
  } catch (err) {
    unstable_rethrow(err);
    console.error("GET /venue failed:", err);
  }
  return FALLBACK_VENUE;
}
