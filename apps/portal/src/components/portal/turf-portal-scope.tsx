"use client";

import Link from "next/link";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { turfPortalPath } from "@/lib/turf-portal-path";

interface PortalContext {
  slug?: string;
  timezone?: string;
  homePath: string;
}

const PortalScope = createContext<PortalContext | undefined>(undefined);

export function TurfPortalScope({ slug, timezone, homePath, children }: PortalContext & { children: ReactNode }) {
  return <PortalScope.Provider value={{ slug, timezone, homePath }}>{children}</PortalScope.Provider>;
}

export const useTurfPortal = () => useContext(PortalScope);

export function PortalLink({ href, prefetch, ...props }: ComponentProps<typeof Link>) {
  const portal = useTurfPortal();
  if (typeof href !== "string") return <Link {...props} href={href} prefetch={prefetch} />;
  const target = portal && (href === "/" || href.startsWith("/#"))
    ? `${portal.homePath}${href.slice(1)}`
    : turfPortalPath(portal?.slug, href);
  const path = target.split(/[?#]/, 1)[0];
  const groundsPath = turfPortalPath(portal?.slug, "/grounds");
  // Prefetch public ground pages. Booking and account data still use their own live reads.
  const preload = href === "/" || href === "/account" || href === "/my-bookings" ||
    path === groundsPath || path.startsWith(`${groundsPath}/`);
  return <Link {...props} href={target} prefetch={prefetch ?? (preload ? true : undefined)} />;
}
