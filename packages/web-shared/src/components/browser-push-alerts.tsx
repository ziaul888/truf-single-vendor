"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type Action =
  | { action: "enable"; endpoint: string; keys: { auth: string; p256dh: string } }
  | { action: "status" | "disable"; endpoint: string };

async function pushApi<T>(path: string, action?: Action, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, action
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action), signal }
    : { cache: "no-store", signal });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error("Couldn’t update browser notifications.");
  return result.data;
}

function deviceSupport() {
  const appleMobile = /iPad|iPhone|iPod/i.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone;
  if (appleMobile && !installed) return "home-screen";
  if (!window.isSecureContext || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  return "supported";
}

async function loadPushState(path: string, automatic: boolean, signal: AbortSignal) {
  const support = deviceSupport();
  if (support !== "supported") return { support, publicKey: null, permission: null, enabled: false };
  const { publicKey } = await pushApi<{ publicKey: string | null }>(path, undefined, signal);
  const permission = Notification.permission;
  let enabled = false;
  if (publicKey && permission === "granted") {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    const matchingSubscription = subscription && matchesKey(subscription, keyBytes(publicKey));
    if (matchingSubscription) {
      const status = await pushApi<{ enabled: boolean }>(path, { action: "status", endpoint: subscription.endpoint }, signal);
      enabled = status.enabled;
    }
    if (!enabled && automatic) {
      try {
        await enroll(path, publicKey, signal);
        enabled = true;
      } catch (error) {
        // Some browsers need a click to create a replacement subscription.
        if (!(error instanceof DOMException && error.name === "NotAllowedError")) throw error;
      }
    }
  }
  return { support, publicKey, permission, enabled };
}

function keyBytes(publicKey: string) {
  const base64 = publicKey.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), (byte) => byte.charCodeAt(0));
}

function matchesKey(subscription: PushSubscription, key: Uint8Array) {
  const currentKey = subscription.options.applicationServerKey;
  if (!currentKey) return true;
  const bytes = new Uint8Array(currentKey);
  return bytes.length === key.length && key.every((byte, index) => byte === bytes[index]);
}

async function enroll(path: string, publicKey: string, signal?: AbortSignal) {
  await navigator.serviceWorker.register("/pwa-worker.js");
  const registration = await navigator.serviceWorker.ready;
  const applicationServerKey = keyBytes(publicKey);
  let subscription = await registration.pushManager.getSubscription();
  signal?.throwIfAborted();
  if (subscription && !matchesKey(subscription, applicationServerKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  const { keys } = subscription.toJSON();
  if (!keys?.auth || !keys.p256dh) throw new Error("Browser subscription is incomplete.");
  await pushApi(path, { action: "enable", endpoint: subscription.endpoint, keys: { auth: keys.auth, p256dh: keys.p256dh } }, signal);
}

function pushQueryKey(path: string, customerId?: string) {
  return ["browser-push", path, customerId ?? null] as const;
}

function usePushState(path: string, customerId?: string) {
  return useQuery({
    queryKey: pushQueryKey(path, customerId),
    queryFn: ({ signal }) => loadPushState(path, Boolean(customerId), signal),
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: "always",
  });
}

export function KeepCustomerPushEnabled({ path, customerId }: { path: string; customerId: string }) {
  usePushState(path, customerId);
  return null;
}

export function BrowserPushAlerts({ path, description, customerId }: { path: string; description: string; customerId?: string }) {
  const queryClient = useQueryClient();
  const state = usePushState(path, customerId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function changeEnrollment(publicKey: string, enabled: boolean) {
    setBusy(true);
    setError("");
    try {
      if (enabled) {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) await pushApi(path, { action: "disable", endpoint: subscription.endpoint });
      } else if (await Notification.requestPermission() === "granted") {
        await enroll(path, publicKey);
      }
      await queryClient.invalidateQueries({ queryKey: pushQueryKey(path, customerId) });
    } catch {
      setError("Couldn’t update notifications. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const info = state.data;
  const publicKey = info?.publicKey;
  const message = info?.support === "home-screen"
    ? "Add TurfOps to your Home Screen, then open it from there to enable notifications."
    : info?.support === "unsupported"
      ? "This browser doesn’t support booking notifications."
      : info?.permission === "denied"
        ? "Allow notifications in your browser settings, then return here."
        : info && !info.publicKey
          ? "Browser notifications are currently unavailable."
          : info?.enabled ? "Notifications are on for this device." : description;

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 text-card-foreground">
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Bell aria-hidden className="size-4 shrink-0" /> Browser notifications</h2>
        <p className="mt-1 text-sm text-muted-foreground" role="status">{state.isPending ? "Checking notifications…" : message}</p>
        {(error || state.isError) && <p className="mt-1 text-sm text-destructive" role="alert">{error || "Couldn’t check notification status."}</p>}
      </div>
      {info && publicKey && info.permission !== "denied" && (!customerId || !info.enabled) && (
        <Button type="button" variant={info.enabled ? "outline" : "default"} className="min-h-11" disabled={busy || state.isFetching}
          onClick={() => void changeEnrollment(publicKey, info.enabled)}>
          {busy ? "Updating…" : info.enabled ? "Disable notifications" : "Enable notifications"}
        </Button>
      )}
      {state.isError && <Button type="button" variant="outline" className="min-h-11" onClick={() => void state.refetch()}>Try again</Button>}
    </section>
  );
}
