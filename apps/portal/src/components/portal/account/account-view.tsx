"use client";

import { turfPortalPath } from "@/lib/turf-portal-path";
import { useTurfPortal } from "@/components/portal/turf-portal-scope";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Loader2, LogOut, Phone, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useCustomerSession, useCustomerSignOut } from "./use-customer-session";
import { CustomerProfileForm } from "./customer-profile-form";
import { AccountBookingsCard } from "./account-bookings-card";
import { SignInEmail } from "./sign-in-email";
import { LinkPhoneForm } from "./link-phone-form";
import { AccountLoadError, SignedOut } from "./my-bookings-view";
import { AccountSkeleton, accountCardClass, accountPageClass } from "@/components/portal/loading/account-skeletons";

/** The signed-in customer's profile: verified phone, name and email, bookings, sign out. */
export function AccountView() {
  const router = useRouter();
  const slug = useTurfPortal()?.slug;
  const session = useCustomerSession();
  const signOut = useCustomerSignOut();

  if (session.isPending) {
    return <AccountSkeleton />;
  }
  if (!session.data && session.isError) {
    return <AccountLoadError title="Couldn’t load your profile" onRetry={() => session.refetch()} />;
  }
  if (!session.data) return <SignedOut title="Your profile" from="/account" />;

  const s = session.data;
  const initial = (s.name ?? "").trim().charAt(0).toUpperCase();

  return (
    <div className={cn(accountPageClass, "space-y-4 sm:space-y-6")}>
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-xl font-extrabold text-accent-foreground">
          {initial || <UserRound className="h-6 w-6" />}
        </span>
        <div className="min-w-0">
          <h1 className="wrap-anywhere text-2xl font-extrabold tracking-tight sm:text-3xl">{s.name ?? "Your profile"}</h1>
          <p className="text-sm text-muted-foreground wrap-anywhere">{s.phone ?? s.verifiedEmail}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        <section className={accountCardClass}>
          <h2 className="font-bold">Personal details</h2>
          {s.needsProfile && (
            <p className="mt-1 text-sm text-accent">Add your name and email so we can send your booking confirmations.</p>
          )}

          {s.phone ? (
          <div className="mt-4 rounded-xl bg-muted/40 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Mobile number</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 font-medium">
              <Phone className="h-4 w-4 text-primary" />{s.phone}
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                <ShieldCheck className="h-3 w-3" />Verified
              </span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Your sign-in number. To use another one, sign out and sign in with it.</p>
          </div>
          ) : (
            <div className="mt-4 rounded-xl border p-4">
              <LinkPhoneForm />
            </div>
          )}

          <div className="mt-4">
            <CustomerProfileForm
              key={s.customerId}
              initial={{ name: s.name ?? undefined, email: s.email ?? undefined }}
              submitLabel={s.needsProfile ? "Save details" : "Save changes"}
              onSaved={() => toast.success("Profile saved")}
            />
          </div>
        </section>

        <div className="space-y-4 sm:space-y-6">
          <SignInEmail session={s} />
          <AccountBookingsCard />
          <section className={accountCardClass}>
            <h2 className="font-bold">Sign out</h2>
            <p className="mt-1 text-sm text-muted-foreground">Signs you out on every device.</p>
            <button type="button" disabled={signOut.isPending}
              onClick={() => signOut.mutate(undefined, { onSuccess: () => { router.push(turfPortalPath(slug)); router.refresh(); } })}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold hover:bg-muted disabled:opacity-60">
              {signOut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              Sign out
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
