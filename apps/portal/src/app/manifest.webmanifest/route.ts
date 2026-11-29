import { appIcons } from "@/lib/app-icons";
import { manifestResponse } from "@/lib/pwa-manifest";
import { isTurfPortalSlug, turfPortalPath } from "@/lib/turf-portal-path";
import { getTurfPortalHome } from "@/services/turf-portal-request";
import { getPublicTurfWebsite, getPublicVenue } from "@/services/website-settings";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("turf");
  if (slug !== null && !isTurfPortalSlug(slug)) return new Response(null, { status: 404 });

  const [venue, home] = slug
    ? [(await getPublicTurfWebsite(slug))?.venue, turfPortalPath(slug)]
    : await Promise.all([getPublicVenue(), getTurfPortalHome()]);
  if (!venue) return new Response(null, { status: 404 });

  return manifestResponse({
    id: slug ? home : "/",
    name: venue.name,
    short_name: venue.name.length > 12 ? venue.name.split(" ")[0] : venue.name,
    description: "Book your turf slot in a few taps.",
    start_url: home,
    scope: slug ? home : "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b2612",
    theme_color: "#110d0c",
    icons: appIcons(undefined, slug ? { turf: slug } : undefined),
  });
}
