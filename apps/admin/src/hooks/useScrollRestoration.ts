"use client";

import { useEffect, type RefObject } from "react";
import { usePathname } from "next/navigation";

const offsets = new Map<string, number>();
let popped = false;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    popped = true;
  });
}

/** A list is usually still fetching when Back lands, so keep reapplying as the page grows tall enough. */
function restore(el: HTMLElement, top: number) {
  if (top === 0) return;
  const deadline = performance.now() + 2000;
  // Only a real gesture cancels: comparing offsets would misread the shifts of a loading list.
  const gestures = ["wheel", "touchstart", "keydown"] as const;
  let cancelled = false;
  const cancel = () => {
    cancelled = true;
  };
  const stop = () => gestures.forEach((e) => window.removeEventListener(e, cancel));
  gestures.forEach((e) => window.addEventListener(e, cancel, { passive: true }));

  const tick = () => {
    if (cancelled) return stop();
    el.scrollTop = top;
    if (el.scrollTop >= top - 1 || performance.now() > deadline) return stop();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * The shell scrolls <main> rather than the document, so the browser restores nothing on Back and
 * staff reopening a booking from halfway down a list land back at the top.
 */
export function useScrollRestoration(ref: RefObject<HTMLElement | null>) {
  const pathname = usePathname();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const key = location.pathname + location.search;

    if (popped) {
      popped = false;
      restore(el, offsets.get(key) ?? 0);
    }

    // Captured before the click navigates: Next scrolls <main> back to the top on the way out,
    // so reading the offset any later than this only ever yields 0.
    const save = () => offsets.set(key, el.scrollTop);
    document.addEventListener("click", save, true);
    window.addEventListener("popstate", save);
    return () => {
      document.removeEventListener("click", save, true);
      window.removeEventListener("popstate", save);
    };
  }, [pathname, ref]);
}
