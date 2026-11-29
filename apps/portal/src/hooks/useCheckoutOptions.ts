"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCheckoutOptions } from "@/lib/portal-bookings";
import { useTurfPortal } from "@/components/portal/turf-portal-scope";

/** Payment options and booking slot limits for customer checkout. */
export function useCheckoutOptions(date?: string, startTime?: string) {
  const portal = useTurfPortal();
  const slot = date && startTime ? { date, startTime } : undefined;
  return useQuery({
    queryKey: ["portal", "checkout-options", portal?.slug ?? null, slot],
    queryFn: () => getCheckoutOptions(portal?.slug, slot),
    staleTime: 60_000,
    refetchOnWindowFocus: slot ? "always" : false,
  });
}

// Recheck the server's cutoff when it arrives, when the timer fires, and when the tab wakes up.
export function useCheckoutDepositWindow(date?: string, startTime?: string) {
  const options = useCheckoutOptions(date, startTime);
  const cutoff = Date.parse(options.data?.bookingMoneyClosesAt ?? "");
  const cutoffPassed = useCallback(() => Date.now() >= cutoff, [cutoff]);
  const subscribe = useCallback((onChange: () => void) => {
    if (!Number.isFinite(cutoff)) return () => {};
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      onChange();
      const delay = cutoff - Date.now();
      if (delay > 0) timer = setTimeout(update, Math.min(delay, 2_147_483_647));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [cutoff]);
  const closed = useSyncExternalStore(subscribe, cutoffPassed, () => false);
  const minimum = options.data?.balanceCheckoutMinimum;
  const requireFull = Number.isFinite(cutoff) ? closed : Boolean(minimum && date && startTime &&
    `${date}T${startTime}` <= `${minimum.date}T${minimum.time}`);
  return { options, requireFull, cutoffPassed };
}
