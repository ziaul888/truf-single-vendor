"use client";

import { useDashboardAudience } from "@/components/dashboard-audience";
import { OwnerSubscription } from "@/components/features/settings/owner-subscription";
import { SettingsLoading } from "@/components/features/settings/settings-load-state";
import { SettingsPageHeader } from "@/components/features/settings/settings-page-header";
import { useMe } from "@/hooks/useMe";

export default function SubscriptionPage() {
  const { data: user, isPending } = useMe(useDashboardAudience());

  if (isPending) return <SettingsLoading />;
  if (user?.role === "owner") return <OwnerSubscription owner={user} />;

  return (
    <SettingsPageHeader
      title="Subscription"
      description="The turf owner can view the subscription and billing history."
    />
  );
}
