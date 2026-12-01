"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronRight, UserRound, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ThemeRadioGroup } from "@/components/theme-toggle";
import { useMe, type DashboardAudience } from "@/hooks/useMe";
import { navForRole } from "@/components/sidebar-nav-data";
import { cn } from "@/lib/utils";

const under = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

function SheetLink({
  href, label, Icon, iconClass, active,
}: {
  href: string; label: string; Icon: LucideIcon; iconClass?: string; active: boolean;
}) {
  return (
    <Dialog.Close asChild>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors active:bg-muted",
          active ? "bg-primary/10 text-primary" : "hover:bg-muted",
        )}
      >
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg bg-muted", iconClass)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <ChevronRight className="size-4 shrink-0 opacity-50" aria-hidden />
      </Link>
    </Dialog.Close>
  );
}

function SheetGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="px-3 pb-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">{title}</h2>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}

/**
 * Phone bottom sheet for the tab bar's More tab: the sections that don't get
 * their own tab (Grounds, Staff, Reports, Settings), plus Profile and theme.
 * Role/plan gating matches the desktop sidebar (navForRole).
 */
export function AdminMoreSheet({ audience = "staff" }: { audience?: DashboardAudience }) {
  const pathname = usePathname();
  const { data: me } = useMe(audience);
  const nav = navForRole(me?.role, me && "tenant" in me ? me.tenant.features : undefined);
  const manageVenue = nav.find((group) => group.label === "Manage venue")?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <p className="text-base font-extrabold tracking-tight">More</p>
        <Dialog.Close asChild>
          <button
            type="button"
            aria-label="Close menu"
            className="grid size-12 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X className="size-5" aria-hidden />
          </button>
        </Dialog.Close>
      </div>

      {manageVenue.length > 0 && (
        <SheetGroup title="Manage venue">
          {manageVenue.map((item) => (
            <SheetLink
              key={item.href}
              href={item.href}
              label={item.label}
              Icon={item.icon}
              iconClass={item.color}
              active={under(pathname, item.href)}
            />
          ))}
        </SheetGroup>
      )}

      <SheetGroup title="Account">
        <SheetLink
          href="/dashboard/profile"
          label="Profile"
          Icon={UserRound}
          active={under(pathname, "/dashboard/profile")}
        />
      </SheetGroup>

      <ThemeRadioGroup />
    </div>
  );
}
