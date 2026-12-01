"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis } from "lucide-react";
import { DialogTrigger } from "@radix-ui/react-dialog";
import type { LucideIcon } from "lucide-react";
import type { MouseEventHandler } from "react";
import { useDashboardAttention } from "@/hooks/useDashboard";
import { cn } from "@/lib/utils";
import { ADMIN_TABS } from "@/components/sidebar-nav-data";

const tabClass = (active: boolean) =>
  cn(
    "no-press relative flex min-h-12 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium transition-colors active:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    active ? "text-primary" : "text-muted-foreground"
  );

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="bg-destructive text-destructive-foreground absolute -top-0.5 left-1/2 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-none font-semibold">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function TabLink({
  href,
  label,
  Icon,
  active,
  badge = 0,
}: {
  href: string;
  label: string;
  Icon: LucideIcon;
  active: boolean;
  badge?: number;
}) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
      <span className="relative grid size-7 place-items-center">
        <Icon className="size-5" aria-hidden />
        <CountBadge count={badge} />
      </span>
      {label}
    </Link>
  );
}

/**
 * Phone/tablet bottom navigation: five destinations, no actions — New booking
 * lives on the Today header and the Bookings page instead. The More tab opens
 * the bottom sheet; it also reads active on section pages without their own tab
 * (Grounds, Staff, Reports, Settings, Profile). Hidden on lg+.
 */
export function AdminTabBar({
  moreOpen,
  onMenuTriggerClick,
}: {
  moreOpen: boolean;
  onMenuTriggerClick: MouseEventHandler<HTMLButtonElement>;
}) {
  const pathname = usePathname().replace(/^\/admin(?=\/|$)/, "/dashboard");
  const { data: attention } = useDashboardAttention();
  const tab = ADMIN_TABS.find(
    ({ href }) => pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`)),
  );
  // toVerify is a subset of toConfirm, so toConfirm alone is the number waiting on staff.
  const waiting = attention?.toConfirm.count ?? 0;

  return (
    <nav
      data-tab-bar
      aria-label="Main"
      className="bg-card shrink-0 select-none border-t pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[max(0.5rem,var(--dashboard-bottom))] lg:hidden"
    >
      <div className="flex h-14 items-stretch gap-2 px-1">
        {ADMIN_TABS.map(({ href, label, icon: Icon }) => (
          <TabLink
            key={href}
            href={href}
            label={label}
            Icon={Icon}
            active={tab?.href === href}
            badge={href === "/dashboard/bookings" ? waiting : undefined}
          />
        ))}
        <DialogTrigger asChild>
          <button
            type="button"
            onClick={onMenuTriggerClick}
            className={tabClass(moreOpen || !tab)}
          >
            <span className="grid size-7 place-items-center">
              <Ellipsis className="pointer-events-none size-5" aria-hidden />
            </span>
            More
          </button>
        </DialogTrigger>
      </div>
    </nav>
  );
}
