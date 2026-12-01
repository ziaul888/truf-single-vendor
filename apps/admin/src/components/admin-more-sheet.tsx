"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronRight, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useMe, type DashboardAudience } from "@/hooks/useMe";
import { ADMIN_TABS, navForRole, type NavItem } from "@/components/sidebar-nav-data";
import { cn } from "@/lib/utils";

const under = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

const sheetRowClass =
  "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors hover:bg-muted active:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

function SheetIcon({ Icon, className }: { Icon: LucideIcon; className?: string }) {
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg bg-muted", className)}>
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

function SheetLink({
  href,
  label,
  Icon,
  iconClass,
  active,
}: {
  href: string;
  label: string;
  Icon: LucideIcon;
  iconClass?: string;
  active: boolean;
}) {
  return (
    <Dialog.Close asChild>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(sheetRowClass, active && "bg-primary/10 text-primary")}
      >
        <SheetIcon Icon={Icon} className={iconClass} />
        <span className="min-w-0 flex-1">{label}</span>
        <ChevronRight className="size-4 shrink-0 opacity-50" aria-hidden />
      </Link>
    </Dialog.Close>
  );
}

function SheetNavItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = item.href === "/dashboard" ? pathname === item.href : under(pathname, item.href);

  if (!item.children?.length) {
    return (
      <SheetLink
        href={item.href}
        label={item.label}
        Icon={item.icon}
        iconClass={item.color}
        active={active}
      />
    );
  }

  return (
    <Collapsible defaultOpen={active}>
      <CollapsibleTrigger
        className={cn("group", sheetRowClass, active && "bg-primary/10 text-primary")}
      >
        <SheetIcon Icon={item.icon} className={item.color} />
        <span className="min-w-0 flex-1">{item.label}</span>
        <ChevronRight
          className="size-4 shrink-0 opacity-50 transition-transform group-data-[state=open]:rotate-90 motion-reduce:transition-none"
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="ms-7 space-y-0.5 border-s ps-2">
        {item.children.map((child) => (
          <SheetLink
            key={child.href}
            href={child.href}
            label={child.label}
            Icon={child.icon}
            active={pathname === child.href}
          />
        ))}
      </CollapsibleContent>
    </Collapsible>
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

export function AdminMoreSheet({
  audience = "staff",
  includeTabLinks,
}: {
  audience?: DashboardAudience;
  includeTabLinks: boolean;
}) {
  const pathname = usePathname().replace(/^\/admin(?=\/|$)/, "/dashboard");
  const { data: me } = useMe(audience);
  const nav = navForRole(me?.role, me && "tenant" in me ? me.tenant.features : undefined);
  const groups = includeTabLinks
    ? nav
    : nav
        .map((group) => ({
          ...group,
          items: group.items.flatMap((item) => {
            const tab = ADMIN_TABS.find(({ href }) => href === item.href);
            if (!tab) return [item];
            const children = item.children?.filter(({ href }) => href !== tab.href);
            return children?.length
              ? [{ ...item, label: tab.submenuLabel ?? item.label, children }]
              : [];
          }),
        }))
        .filter(({ items }) => items.length > 0);

  return (
    <>
      <div className="shrink-0 pt-2">
        <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-muted-foreground/30" />
        <div className="flex items-center justify-between pb-2 ps-1">
          <Dialog.Title className="text-base font-extrabold tracking-tight">
            {includeTabLinks ? "Admin menu" : "More"}
          </Dialog.Title>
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
      </div>

      <nav
        aria-label="Admin navigation"
        className="min-h-0 space-y-4 overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        {groups.map((group) => (
          <SheetGroup key={group.label} title={group.label}>
            {group.items.map((item) => (
              <SheetNavItem key={item.href} item={item} pathname={pathname} />
            ))}
          </SheetGroup>
        ))}
      </nav>
    </>
  );
}
