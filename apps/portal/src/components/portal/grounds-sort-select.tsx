"use client";

import { useTurfPortal } from "@/components/portal/turf-portal-scope";
import { turfPortalPath } from "@/lib/turf-portal-path";
import { useRouter } from "next/navigation";
import { groundsHref, type GroundSort, type GroundsQuery } from "./grounds-query";

const OPTIONS: { value: GroundSort; label: string }[] = [
  { value: "recommended", label: "Sort: Recommended" },
  { value: "price-asc", label: "Price: Low to high" },
  { value: "price-desc", label: "Price: High to low" },
  { value: "format", label: "Format: Smallest first" },
];

export function GroundsSortSelect({ query }: { query: GroundsQuery }) {
  const slug = useTurfPortal()?.slug;
  const router = useRouter();
  return (
    <select
      aria-label="Sort grounds"
      value={query.sort}
      onChange={(e) => router.push(turfPortalPath(slug, groundsHref(query, { sort: e.target.value as GroundSort })))}
      className="min-h-11 max-w-full rounded-lg border bg-card px-3 py-2 text-base md:min-h-0 md:text-sm"
    >
      {OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
