"use client";

import { PortalLink as Link, useTurfPortal } from "@/components/portal/turf-portal-scope";
import { turfPortalPath } from "@/lib/turf-portal-path";
import { usePathname } from "next/navigation";
import { CalendarDays, House, Trophy, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCustomerSession } from "@/components/portal/account/use-customer-session";
import { CustomerSignInLink } from "@/components/portal/account/customer-sign-in-dialog";

interface Tab {
  href: string;
  label: string;
  Icon: LucideIcon;
  active: boolean;
  bookingAction?: boolean;
  signIn?: boolean;
}

/** The shell reserves space for tabs or a route's fixed action area. */
export function PortalTabBar({ bookHref }: { bookHref: string }) {
  const portal = useTurfPortal();
  const slug = portal?.slug;
  const fullPath = usePathname();
  const base = turfPortalPath(slug);
  const inTurf = slug && (fullPath === base || fullPath.startsWith(base + "/"));
  const pathname = fullPath === portal?.homePath ? "/" : inTurf ? fullPath.slice(base.length) : fullPath;
  const tabs = useTabs(pathname, bookHref);
  return (
    <nav
      data-portal-tabs
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 select-none border-t border-sidebar-border bg-sidebar pr-[max(0.5rem,env(safe-area-inset-right))] pb-[env(safe-area-inset-bottom)] pl-[max(0.5rem,env(safe-area-inset-left))] text-sidebar-foreground md:hidden"
    >
      <ul className="mx-auto grid h-(--portal-tabs-height) max-w-md grid-cols-4 gap-2 py-1">
        {tabs.map(({ href, label, Icon, active, bookingAction, signIn }) => {
          const TabLink = signIn ? CustomerSignInLink : Link;
          return (
            <li key={label} className="min-w-0">
              <TabLink
                href={href}
                data-football-kick={bookingAction}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "no-press flex h-full min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-center text-[11px] leading-none font-semibold motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                  active
                    ? "bg-accent/18 text-accent ring-1 ring-accent/25 ring-inset hover:bg-accent/24 active:bg-accent/30"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground active:bg-sidebar-foreground/15",
                )}
              >
                <Icon aria-hidden className="size-5 shrink-0" strokeWidth={active ? 2.5 : 2} />
                <span className="text-balance">{label}</span>
              </TabLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The Account tab opens sign-in over the current page for guests. */
function useTabs(pathname: string, bookHref: string): Tab[] {
  const { data: session } = useCustomerSession();
  const signInHref = `/sign-in?from=${encodeURIComponent(pathname)}`;
  const accountHref = session ? "/account" : signInHref;
  return [
    { href: "/", label: "Home", Icon: House, active: pathname === "/" },
    { href: bookHref, label: "Book", Icon: Trophy, active: pathname.startsWith("/grounds") || pathname === "/checkout", bookingAction: true },
    { href: "/my-bookings", label: "My bookings", Icon: CalendarDays, active: pathname.startsWith("/my-bookings") || pathname.startsWith("/confirmation") },
    { href: accountHref, label: "Account", Icon: UserRound, active: pathname.startsWith("/account"), signIn: !session },
  ];
}
