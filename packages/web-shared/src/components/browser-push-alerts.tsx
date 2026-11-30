"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";

type Action =
  | { action: "enable"; endpoint: string; keys: { auth: string; p256dh: string } }
  | { action: "status" | "disable"; endpoint: string };

class PushApiError extends Error {
  constructor(readonly status: number, readonly code?: string, readonly unsupportedEndpoint = false) {
    super("The notification API could not complete the request.");
  }
}

async function pushApi<T>(path: string, action?: Action, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, action
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action), signal }
    : { cache: "no-store", signal });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    const unsupportedEndpoint = result?.code === "VALIDATION_FAILED" &&
      Array.isArray(result.details) && result.details.some((detail: { field?: string }) => detail.field === "endpoint");
    throw new PushApiError(response.status, result?.code, unsupportedEndpoint);
  }
  return result.data;
}

function enrollmentIssue(error: unknown) {
  if (error instanceof PushApiError) {
    if (error.status === 401) return "Your session expired. Sign in again to manage notifications.";
    if (error.code === "OWNER_ORIGIN_DENIED") return "This website address can’t save notification settings.";
    if (error.code === "PUSH_UNAVAILABLE") return "Browser notifications are currently unavailable.";
    if (error.unsupportedEndpoint) return "TurfOps couldn’t use this browser’s push service. Try an updated Chrome, Firefox, or Safari browser.";
    return "TurfOps couldn’t save the notification settings. Please try again.";
  }
  if (error instanceof DOMException) {
    if (Notification.permission === "denied") return "Allow notifications in your browser settings, then try again.";
    if (error.name === "NotAllowedError") return "Your browser blocked enrollment. Try Enable notifications again in a regular browser window.";
    if (error.name === "AbortError" || error.name === "NotSupportedError") {
      return "Your browser couldn’t connect to its push service. Check device and browser notification permissions, then try again in a regular window.";
    }
  }
  return "Couldn’t connect to browser notifications. Check your connection and try again.";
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
  let enrollmentError: unknown;
  if (publicKey && permission === "granted") {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription && matchesKey(subscription, keyBytes(publicKey))) {
        const status = await pushApi<{ enabled: boolean }>(path, { action: "status", endpoint: subscription.endpoint }, signal);
        enabled = status.enabled;
      }
      if (!enabled && automatic) {
        await enroll(path, publicKey, signal);
        enabled = true;
      }
    } catch (error) {
      signal.throwIfAborted();
      // Some browsers need a click to create a replacement subscription.
      if (!(error instanceof DOMException && error.name === "NotAllowedError")) enrollmentError = error;
    }
  }
  return { support, publicKey, permission, enabled, enrollmentError };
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
  const existing = await navigator.serviceWorker.getRegistration();
  if (!existing) await navigator.serviceWorker.register("/pwa-worker.js");
  const registration = existing?.active ? existing : await navigator.serviceWorker.ready;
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

export function BrowserPushAlerts({ path, description, customerId, dashboardUrl }: {
  path: string;
  description: string;
  customerId?: string;
  dashboardUrl?: string;
}) {
  const queryClient = useQueryClient();
  const state = usePushState(path, customerId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const errorId = useId();

  async function changeEnrollment(publicKey: string, enabled: boolean) {
    setBusy(true);
    setError(null);
    try {
      if (enabled) {
        const registration = await navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) await pushApi(path, { action: "disable", endpoint: subscription.endpoint });
      } else if (Notification.permission === "granted" || await Notification.requestPermission() === "granted") {
        await enroll(path, publicKey);
      }
      await queryClient.invalidateQueries({ queryKey: pushQueryKey(path, customerId) });
    } catch (error) {
      setError(error);
    } finally {
      setBusy(false);
    }
  }

  const info = state.data;
  const publicKey = info?.publicKey;
  const failure = error ?? info?.enrollmentError ?? state.error;
  const originDenied = failure instanceof PushApiError && failure.code === "OWNER_ORIGIN_DENIED";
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
        {failure ? <p id={errorId} className="mt-1 text-sm text-destructive" role="alert">{enrollmentIssue(failure)}</p> : null}
      </div>
      {originDenied && dashboardUrl ? (
        <Button asChild variant="outline" className="min-h-11">
          <a href={dashboardUrl}>Open TurfOps dashboard</a>
        </Button>
      ) : info && publicKey && info.permission !== "denied" && (!customerId || !info.enabled) && (
        <Button type="button" variant={info.enabled ? "outline" : "default"} className="min-h-11" disabled={busy || state.isFetching} aria-describedby={failure ? errorId : undefined}
          onClick={() => void changeEnrollment(publicKey, info.enabled)}>
          {busy ? "Updating…" : info.enabled ? "Disable notifications" : "Enable notifications"}
        </Button>
      )}
      {state.isError && !info && !originDenied && <Button type="button" variant="outline" className="min-h-11" onClick={() => void state.refetch()}>Try again</Button>}
    </section>
  );
}
