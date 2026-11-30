"use client";

import { KeepCustomerPushEnabled } from "@/components/browser-push-alerts";
import { useTurfPortal } from "@/components/portal/turf-portal-scope";
import { turfPortalApiPrefix } from "@/lib/turf-portal-path";
import { useCustomerSession } from "./use-customer-session";

export function CustomerPushSync() {
  const slug = useTurfPortal()?.slug;
  const { data: session } = useCustomerSession();
  if (!session?.customerId || !session.phone) return null;
  return <KeepCustomerPushEnabled path={`/api/v1${turfPortalApiPrefix(slug)}/customer/push`} customerId={session.customerId} />;
}
