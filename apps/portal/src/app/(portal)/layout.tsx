import type { Metadata, Viewport } from "next";
import { Phone } from "lucide-react";
import { getPublicWebsite } from "@/services/website-settings";
import { bookingHref } from "@/services/portal-grounds";
import type { PublicVenue } from "@/types/settings";
import { VenueMark } from "@/components/portal/venue-mark";
import { MobileMenu } from "@/components/portal/mobile-menu";
import { AdminDashboardLink } from "@/components/portal/admin-dashboard-link";
import { CustomerNav } from "@/components/portal/account/customer-nav";
import { CustomerPushSync } from "@/components/portal/account/customer-push-sync";
import { CustomerSignInProvider } from "@/components/portal/account/customer-sign-in-dialog";
import { PortalTabBar } from "@/components/portal/portal-tab-bar";
import { PortalFooter } from "@/components/portal/portal-footer";
import { PwaInstallPrompt } from "@/components/pwa-install-prompt";
import { ThemeToggle } from "@/components/theme-toggle";
import { FootballClickFeedback } from "@/components/portal/football-click-feedback";
import { PortalLink as Link, TurfPortalScope } from "@/components/portal/turf-portal-scope";
import { getTurfPortalHome, getTurfPortalSlug } from "@/services/turf-portal-request";
import { turfPortalPath } from "@/lib/turf-portal-path";
import { socialMetadata, venueDescription } from "@/lib/seo";
import { tabIcons } from "@/lib/app-icons";
import { cn } from "@/lib/utils";

function portalManifest(slug?: string) {
  return slug ? `/manifest.webmanifest?turf=${encodeURIComponent(slug)}` : "/manifest.webmanifest";
}

/** The browser / status bar takes the Pitch (dark green) colour, matching the manifest. */
export const viewport: Viewport = { themeColor: "#0b2612" };

export async function generateMetadata(): Promise<Metadata> {
  const slug = await getTurfPortalSlug();
  const { venue } = await getPublicWebsite(slug);
  const description = venueDescription(venue.name, venue.address);
  return {
    title: { default: venue.name, template: `%s · ${venue.name}` },
    description,
    ...(slug && { alternates: { canonical: turfPortalPath(slug) } }),
    icons: tabIcons(slug ? { turf: slug } : undefined),
    manifest: portalManifest(slug),
    ...socialMetadata({ title: venue.name, description, siteName: venue.name }),
    appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: venue.name },
  };
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const slug = await getTurfPortalSlug();
  const [{ venue, social, sections }, bookHref, homePath] = await Promise.all([
    getPublicWebsite(slug), bookingHref(slug), getTurfPortalHome(slug),
  ]);
  return (
    <TurfPortalScope slug={slug} timezone={slug ? venue.locale.timezone : undefined} homePath={homePath}>
      <FootballClickFeedback className={cn(
        "portal-shell flex min-h-dvh flex-col bg-background text-foreground",
        "[--portal-tabs-height:3.5rem] [--portal-action-height:4.5rem]",
        "max-lg:pb-[calc(var(--portal-tabs-height)+1px+env(safe-area-inset-bottom))]",
        "max-lg:has-[[data-mobile-cta]]:pb-[calc(var(--portal-action-height)+1px+env(safe-area-inset-bottom))]",
        "has-[[data-mobile-cta]]:[&_[data-portal-tabs]]:hidden",
      )}>
        <CustomerSignInProvider>
          <CustomerPushSync />
          <PortalHeader venue={venue} bookHref={bookHref} />
          <main id="portal-main" tabIndex={-1} className="flex-1">{children}</main>
          <PortalFooter venue={venue} social={social} bookHref={bookHref} showBookingGuide={sections.howItWorks.enabled} />
          <PortalTabBar bookHref={bookHref} />
          <PwaInstallPrompt
            appName={venue.name}
            manifest={portalManifest(slug)}
            // Home, and after a booking is made — the confirmation page is the
            // moment a customer most wants the app on their home screen.
            exactPaths={[homePath]}
            paths={[turfPortalPath(slug, "/confirmation")]}
            className="bottom-[calc(var(--portal-tabs-height)+0.75rem+env(safe-area-inset-bottom))] lg:bottom-[calc(0.75rem+env(safe-area-inset-bottom))]"
          />
        </CustomerSignInProvider>
      </FootballClickFeedback>
    </TurfPortalScope>
  );
}

function PortalHeader({ venue, bookHref }: { venue: PublicVenue; bookHref: string }) {
  return (
    // The top padding clears the status bar when the app runs full-screen.
    <header className="sticky top-0 z-40 border-b border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top)] text-sidebar-foreground">
      <div className="portal-safe-x mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 md:h-16 md:px-6 lg:px-8">
        <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-accent">
          <VenueMark logoUrl={venue.logoUrl} name={venue.name} />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-base font-extrabold tracking-tight">{venue.name}</span>
            {venue.tagline && <span className="hidden text-[10px] opacity-60 md:block">{venue.tagline}</span>}
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm md:flex">
          <Link href={bookHref} className="hover:text-accent">Our grounds</Link>
          <Link href="/#how" className="hover:text-accent">How it works</Link>
          <Link href="/my-bookings" className="hover:text-accent">My bookings</Link>
          <Link href="/#visit" className="hover:text-accent">Visit us</Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {venue.phone && (
            <a
              href={`tel:${venue.phone.replace(/\s/g, "")}`}
              className="mr-2 hidden items-center gap-1 text-xs opacity-80 hover:text-accent xl:inline-flex"
            >
              <Phone className="h-3.5 w-3.5" /> {venue.phone}
            </a>
          )}
          <AdminDashboardLink />
          <span className="hidden md:contents"><ThemeToggle /></span>
          {/* Phones reach the account and booking from the tab bar, leaving the venue name room */}
          <span className="hidden md:contents"><CustomerNav /></span>
          <Link
            href={bookHref}
            data-football-kick
            className="hidden h-10 items-center whitespace-nowrap rounded-lg bg-accent px-3 text-sm font-semibold text-accent-foreground hover:opacity-90 sm:px-4 md:inline-flex"
          >
            Book now
          </Link>
          <MobileMenu phone={venue.phone} />
        </div>
      </div>
    </header>
  );
}
