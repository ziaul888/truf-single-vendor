import { ArrowRight, ArrowUpRight, Facebook, Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PortalLink as Link } from "@/components/portal/turf-portal-scope";
import { VenueMark } from "@/components/portal/venue-mark";
import { directionsUrl } from "@/lib/maps";
import { cn } from "@/lib/utils";
import type { PublicVenue } from "@/types/settings";
import type { WebsiteSettings } from "@/validations/website-settings";

const SOCIAL_LINKS = [
  { key: "facebook", label: "Facebook", Icon: Facebook },
  { key: "instagram", label: "Instagram", Icon: Instagram },
  { key: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
] as const;

const focusClass = "rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const navLinkClass = cn("inline-flex min-h-11 items-center gap-2 py-2.5 text-sm hover:text-accent", focusClass);

export function PortalFooter({ venue, social, bookHref, showBookingGuide }: {
  venue: PublicVenue;
  social: WebsiteSettings["social"];
  bookHref: string;
  showBookingGuide: boolean;
}) {
  const socialLinks = SOCIAL_LINKS.filter(({ key }) => social[key]);
  const phone = venue.phone.replace(/[^\d+]/g, "");
  const address = venue.address.trim();
  const mapHref = venue.mapUrl.trim() || (address && directionsUrl(address));
  const contacts = [
    { href: phone && `tel:${phone}`, value: venue.phone, Icon: Phone },
    { href: venue.email && `mailto:${venue.email}`, value: venue.email, Icon: Mail },
    { href: mapHref, value: address || "Get directions", Icon: MapPin, external: true },
  ].filter(({ href }) => href);

  return (
    <footer className="border-t border-sidebar-border bg-sidebar text-sidebar-foreground max-lg:[&_a]:scroll-mb-[calc(var(--portal-action-height)+env(safe-area-inset-bottom)+0.5rem)]">
      {/* Phones: compact Call + Directions only — the full footer is desktop-only. */}
      {(phone || mapHref) && (
        <div className="portal-safe-x mx-auto flex max-w-7xl gap-3 py-3 md:hidden">
          {phone && (
            <a href={`tel:${phone}`} className={cn("flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-accent text-sm font-semibold text-accent-foreground hover:opacity-90", focusClass)}>
              <Phone aria-hidden className="size-4 shrink-0" />Call
            </a>
          )}
          {mapHref && (
            <a href={mapHref} target="_blank" rel="noopener noreferrer" className={cn("flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-sidebar-border text-sm font-semibold hover:text-accent", focusClass)}>
              <MapPin aria-hidden className="size-4 shrink-0 text-accent" />Directions
            </a>
          )}
        </div>
      )}
      <div className="portal-safe-x mx-auto hidden max-w-7xl md:block md:px-6 lg:px-8">
        <div className={cn(
          "grid gap-y-5 py-6 md:gap-x-8 md:py-10 lg:gap-x-12",
          contacts.length ? "md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.7fr)_minmax(0,1fr)]" : "md:grid-cols-2",
        )}>
          <div className="min-w-0">
            <Link href="/" className={cn("inline-flex min-h-11 max-w-full items-center gap-3", focusClass)}>
              <span aria-hidden><VenueMark logoUrl={venue.logoUrl} name={venue.name} /></span>
              <span className="min-w-0">
                <span className="block wrap-anywhere text-lg font-extrabold leading-tight tracking-tight">{venue.name}</span>
                {venue.tagline && (
                  <span className="mt-1 block max-w-xs wrap-anywhere text-sm text-sidebar-foreground/75">{venue.tagline}</span>
                )}
              </span>
            </Link>

            {socialLinks.length > 0 && (
              <ul aria-label="Social media" className="mt-4 flex flex-wrap gap-2">
                {socialLinks.map(({ key, label, Icon }) => (
                  <li key={key}>
                    <a
                      href={social[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      className={cn("grid size-11 place-items-center border border-sidebar-border bg-sidebar-accent transition-colors hover:text-accent", focusClass)}
                    >
                      <Icon aria-hidden className="size-4" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="Footer" className="hidden min-w-0 md:block">
            <h2 className="mb-1 text-sm font-semibold">Explore</h2>
            <ul className="text-sidebar-foreground/80">
              <li>
                <Link href={bookHref} data-football-kick className={cn(navLinkClass, "font-semibold text-accent")}>
                  Book a slot <ArrowRight aria-hidden className="size-4 shrink-0 rtl:rotate-180" />
                </Link>
              </li>
              <li><Link href="/my-bookings" className={navLinkClass}>My bookings</Link></li>
              {showBookingGuide && <li><Link href="/#how" className={navLinkClass}>How it works</Link></li>}
            </ul>
          </nav>

          {contacts.length > 0 && (
            <div className="min-w-0 border-t border-sidebar-border pt-5 md:border-t-0 md:pt-0">
              <h2 className="mb-2 text-sm font-semibold">Contact</h2>
              <address className="not-italic">
                <ul className="space-y-2">
                  {contacts.map(({ href, value, Icon, external }) => (
                    <li key={href}>
                      <a
                        href={href}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noopener noreferrer" : undefined}
                        aria-label={external && address ? `Get directions to ${address}` : undefined}
                        className={cn("flex min-h-11 items-center gap-3 bg-sidebar-accent px-2.5 py-1.5 text-sm text-sidebar-foreground/90 transition-colors hover:text-accent", focusClass)}
                      >
                        <Icon aria-hidden className="size-4 shrink-0 text-accent" />
                        <span className="min-w-0 flex-1 wrap-anywhere">{value}</span>
                        {external && <ArrowUpRight aria-hidden className="size-4 shrink-0 text-sidebar-foreground/65 rtl:-scale-x-100" />}
                      </a>
                    </li>
                  ))}
                </ul>
              </address>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 border-t border-sidebar-border py-4 text-xs text-sidebar-foreground/70">
          <small className="wrap-anywhere text-xs">© {new Date().getFullYear()} {venue.name}</small>
          {process.env.NODE_ENV !== "production" && (
            <a href="/login" className={cn("inline-flex min-h-11 items-center font-medium text-accent", focusClass)}>
              Dev admin
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
