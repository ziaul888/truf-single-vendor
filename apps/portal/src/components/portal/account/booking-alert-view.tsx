"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { accountPageClass } from "@/components/portal/loading/account-skeletons";
import { PortalLink as Link, useTurfPortal } from "@/components/portal/turf-portal-scope";
import { getBookingAlertLink, PortalApiError, toAppPath } from "@/lib/portal-bookings";
import { AccountLoadError, SignedOut } from "./my-bookings-view";
import { useCustomerSession } from "./use-customer-session";

export function BookingAlertView({ id }: { id: string }) {
  const slug = useTurfPortal()?.slug;
  const session = useCustomerSession();
  const router = useRouter();
  const booking = useQuery({
    queryKey: ["customer", "booking-alert", slug, session.data?.customerId, id],
    queryFn: () => getBookingAlertLink(id, slug),
    enabled: Boolean(session.data),
    retry: false,
    gcTime: 0,
  });
  const confirmationUrl = booking.data?.confirmationUrl;
  useEffect(() => {
    if (confirmationUrl && session.data) router.replace(toAppPath(confirmationUrl));
  }, [confirmationUrl, router, session.data]);

  const expiredSession = booking.error instanceof PortalApiError && booking.error.code === "UNAUTHENTICATED";
  if ((!session.isPending && !session.data && !session.isError) || expiredSession) {
    return <SignedOut title="Open your booking" from={`/my-bookings?alert=${id}`} />;
  }
  if (session.isError) return <AccountLoadError title="Couldn’t sign you in" onRetry={() => session.refetch()} />;
  if (booking.error instanceof PortalApiError && booking.error.code === "BOOKING_NOT_FOUND") {
    return (
      <div className={accountPageClass}>
        <h1 className="text-2xl font-bold">Booking unavailable</h1>
        <Link href="/my-bookings" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline">Back to My bookings</Link>
      </div>
    );
  }
  if (booking.isError) return <AccountLoadError title="Couldn’t open this booking" onRetry={() => booking.refetch()} />;
  return <p className={accountPageClass} role="status">Opening your booking…</p>;
}
