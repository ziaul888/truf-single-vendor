"use client";

import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Position indicator for the featured-grounds snap carousel on phones
 * (desktop shows a grid, so this is hidden from sm up). Tracks the
 * carousel's scroll position and lets the user jump to a card by tapping
 * a dot. The carousel element is found by id so the server-rendered
 * section stays a server component.
 */
export function CarouselIndicator({ count, targetId }: { count: number; targetId: string }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const onScroll = () => {
      const card = el.querySelector("li");
      const step = card ? card.getBoundingClientRect().width + 12 : el.clientWidth;
      setActive(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step))));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, [count, targetId]);

  const goTo = useCallback((index: number) => {
    const el = document.getElementById(targetId);
    const card = el?.querySelector("li");
    if (!el || !card) return;
    el.scrollTo({ left: index * (card.getBoundingClientRect().width + 12), behavior: "smooth" });
  }, [targetId]);

  if (count <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-center gap-2 sm:hidden" aria-label={`${active + 1} of ${count} grounds`}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => goTo(i)}
          aria-label={`Go to ground ${i + 1} of ${count}`}
          aria-current={i === active}
          className={cn(
            "h-2 rounded-full transition-all",
            i === active ? "w-6 bg-primary" : "w-2 bg-muted-foreground/40",
          )}
        />
      ))}
      <span className="ml-1 text-xs font-semibold text-muted-foreground" aria-hidden>
        {active + 1} of {count}
      </span>
    </div>
  );
}
