import type { Metadata, MetadataRoute } from "next";

export type IconSource = "owner" | "platform" | { turf: string };

export function appIconUrl(size: number, source?: IconSource, path = "/app-icon", maskable = false) {
  const params = new URLSearchParams({ size: String(size) });
  if (typeof source === "string") params.set("brand", source);
  else if (source) params.set("turf", source.turf);
  if (maskable) params.set("maskable", "1");
  return `${path}?${params}`;
}

export function tabIcons(source?: IconSource, path?: string): NonNullable<Metadata["icons"]> {
  return {
    icon: { url: appIconUrl(32, source, path), sizes: "32x32", type: "image/png" },
    apple: { url: appIconUrl(180, source, path), sizes: "180x180", type: "image/png" },
  };
}

export const DEFAULT_TAB_ICONS = { icon: "/platform-icon.svg", apple: "/platform-icon.svg" };

/** The icon route renders the appropriate venue or platform branding for each size. */
export const appIcons = (path?: string, source?: IconSource): MetadataRoute.Manifest["icons"] => [
  { src: appIconUrl(192, source, path), sizes: "192x192", type: "image/png", purpose: "any" },
  { src: appIconUrl(512, source, path), sizes: "512x512", type: "image/png", purpose: "any" },
  { src: appIconUrl(512, source, path, true), sizes: "512x512", type: "image/png", purpose: "maskable" },
];
