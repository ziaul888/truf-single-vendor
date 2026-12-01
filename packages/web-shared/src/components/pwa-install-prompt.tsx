"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { ArrowDownToLine, Share } from "lucide-react";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

interface BrowserInstallEvent extends Event {
  prompt(): Promise<unknown>;
}

declare global {
  interface Window {
    turfOpsInstallOffer?: { manifest: string; event: BrowserInstallEvent };
  }
}

const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function isAppleSafari() {
  const { userAgent, platform, maxTouchPoints } = navigator;
  const isAppleMobile = /iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
  return isAppleMobile && /Safari/.test(userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram/.test(userAgent);
}

function snoozed(key: string) {
  try {
    return Number(localStorage.getItem(key)) > Date.now();
  } catch {
    return false;
  }
}

type Offer = { manifest: string; event: BrowserInstallEvent | null };

/** A nonmodal install offer. The browser's native prompt only runs after an explicit tap. */
export function PwaInstallPrompt({ appName, manifest, paths, exactPaths = [], className }: {
  appName: string;
  manifest: string;
  paths: readonly string[];
  exactPaths?: readonly string[];
  className?: string;
}) {
  const pathname = usePathname();
  const titleId = useId();
  const storageKey = `turfops:install-snooze:${manifest}`;
  // Paths are prefixes, so a dynamic page like /confirmation/<id> matches "/confirmation".
  const allowed = exactPaths.includes(pathname) ||
    paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const [offer, setOffer] = useState<Offer | null>(null);
  const [visibleFor, setVisibleFor] = useState<string>();
  const [dismissedFor, setDismissedFor] = useState<string>();

  useEffect(() => {
    if (!window.isSecureContext) return;
    const displayMode = window.matchMedia("(display-mode: standalone)");
    const address = new URL(manifest, window.location.origin).href;
    function detectOffer() {
      if (displayMode.matches || (navigator as Navigator & { standalone?: boolean }).standalone) {
        setOffer(null);
        return;
      }
      const native = window.turfOpsInstallOffer;
      if (native?.manifest === address) {
        setOffer({ manifest, event: native.event });
      } else {
        setOffer(isAppleSafari() ? { manifest, event: null } : null);
      }
    }
    const onInstalled = () => {
      setOffer(null);
      setDismissedFor(manifest);
    };
    const initial = window.setTimeout(detectOffer, 0);
    window.addEventListener("beforeinstallprompt", detectOffer);
    window.addEventListener("appinstalled", onInstalled);
    displayMode.addEventListener("change", detectOffer);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("beforeinstallprompt", detectOffer);
      window.removeEventListener("appinstalled", onInstalled);
      displayMode.removeEventListener("change", detectOffer);
    };
  }, [manifest]);

  useEffect(() => {
    if (!allowed || offer?.manifest !== manifest || dismissedFor === manifest) return;
    const timer = window.setTimeout(() => {
      if (!snoozed(storageKey)) setVisibleFor(manifest);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [allowed, offer, manifest, dismissedFor, storageKey]);

  function dismiss() {
    setDismissedFor(manifest);
    try {
      localStorage.setItem(storageKey, String(Date.now() + SNOOZE_MS));
    } catch {
      // Keep the offer dismissed for this visit even when browser storage is unavailable.
    }
  }

  if (!allowed || !offer || offer.manifest !== manifest || visibleFor !== manifest || dismissedFor === manifest) return null;

  const { event } = offer;
  return (
    <aside
      aria-labelledby={titleId}
      onKeyDown={(key) => { if (key.key === "Escape") dismiss(); }}
      className={cn(
        "fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-40 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border bg-card p-4 text-card-foreground shadow-xl sm:left-auto sm:w-96",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <ArrowDownToLine aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 space-y-1">
          <h2 id={titleId} className="wrap-anywhere text-base font-bold leading-tight">Install {appName}</h2>
          <p className="text-sm text-muted-foreground">
            {event
              ? "Open it directly from your home screen or app launcher."
              : <>In Safari, tap <Share aria-hidden className="inline size-3.5 align-text-bottom" /> <strong>Share</strong>, choose <strong>Add to Home Screen</strong>, then turn on <strong>Open as Web App</strong> if shown and tap <strong>Add</strong>.</>}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <Button type="button" variant={event ? "ghost" : "outline"} className="min-h-11" onClick={dismiss}>
          {event ? "Not now" : "Got it"}
        </Button>
        {event && (
          <Button type="button" className="min-h-11" onClick={() => {
            delete window.turfOpsInstallOffer;
            dismiss();
            void event.prompt().catch(() => {});
          }}>
            Install app
          </Button>
        )}
      </div>
    </aside>
  );
}
