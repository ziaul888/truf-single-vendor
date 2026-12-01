"use client";

import { DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { Loader2, Mail, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChangePasswordForm } from "@/components/features/users/change-password-form";
import { ROLE_META } from "@/components/features/users/role-meta";
import { useMe } from "@/hooks/useMe";
import { useDashboardAudience } from "@/components/dashboard-audience";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { data: me, isLoading, isError, isFetching, refetch } = useMe(useDashboardAudience());

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !me) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <DashboardPageHeader title="My Profile" description="Review your account details and change your password." />
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
        >
          <p>Couldn&apos;t load your profile.</p>
          <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>Try again</Button>
        </div>
      </div>
    );
  }

  const role = me.role === "owner"
    ? { ...ROLE_META.admin, label: "Owner", summary: "Manage your turf, staff and bookings." }
    : ROLE_META[me.role];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <DashboardPageHeader title="My Profile" description="Review your account details and change your password." />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-5 p-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
            {me.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="flex items-center gap-2 text-lg font-semibold">
              <UserRound className="h-4 w-4 text-muted-foreground" /> {me.name}
            </p>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4" /> {me.email}
            </p>
            <p className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
              <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold", role.badge)}>
                {role.label}
              </span>
              <span className="text-muted-foreground">{role.summary}</span>
            </p>
          </div>
        </CardContent>
      </Card>

      <ChangePasswordForm />
    </div>
  );
}
