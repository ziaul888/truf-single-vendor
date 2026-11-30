import type { Metadata } from "next";
import { BookingAlertView } from "@/components/portal/account/booking-alert-view";
import { MyBookingsView } from "@/components/portal/account/my-bookings-view";

export const metadata: Metadata = { title: "My bookings" };

export default async function MyBookingsPage({ searchParams }: { searchParams: Promise<{ alert?: string | string[] }> }) {
  const { alert } = await searchParams;
  if (typeof alert === "string" && /^[a-f0-9-]{36}$/i.test(alert)) return <BookingAlertView id={alert} />;
  return <MyBookingsView />;
}
