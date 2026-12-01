"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { AdminTabBar } from "@/components/admin-tab-bar";
import { AdminMoreSheet } from "@/components/admin-more-sheet";
import { useMe, type DashboardAudience } from "@/hooks/useMe";
import { useScrollRestoration } from "@/hooks/useScrollRestoration";
import { DashboardAudienceProvider } from "@/components/dashboard-audience";
import { TenantDashboardContent } from "@/components/tenant-dashboard-content";
import { DashboardAccent } from "@/components/dashboard-accent";
import { appearanceEndpoint } from "@/lib/appearance-endpoint";
import { cn } from "@/lib/utils";
import styles from "./dashboard-shell.module.css";

const DESKTOP_QUERY = "(min-width: 1024px)";

export function DashboardShell({
  children,
  audience = "staff",
}: {
  children: React.ReactNode;
  audience?: DashboardAudience;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [includeTabLinks, setIncludeTabLinks] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const { data: me } = useMe(audience);
  useScrollRestoration(mainRef);
  const tenant = me && "tenant" in me ? me.tenant : undefined;

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const sync = () => {
      if (mq.matches) setMobileOpen(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  function rememberMenuTrigger(event: MouseEvent<HTMLButtonElement>, fromHeader = false) {
    menuTriggerRef.current = event.currentTarget;
    setIncludeTabLinks(fromHeader);
  }

  return (
    <DashboardAudienceProvider audience={audience}>
      <DashboardAccent endpoint={appearanceEndpoint} id={tenant?.status === "suspended" ? undefined : tenant?.id} />
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        {/* The tab bar steps aside while a page shows its own MobileActionBar. */}
        <div className={cn("bg-background flex h-dvh overflow-hidden", styles.shell)}>
          <div className="hidden lg:block">
            <Sidebar collapsed={collapsed} onCollapse={setCollapsed} audience={audience} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <Topbar
              audience={audience}
              onMenuTriggerClick={(event) => rememberMenuTrigger(event, true)}
            />
            <main ref={mainRef} className={cn("relative flex-1 overflow-y-auto py-4 md:py-6", styles.content)}>
              {audience === "owner" ? <TenantDashboardContent>{children}</TenantDashboardContent> : children}
            </main>
            <AdminTabBar moreOpen={mobileOpen} onMenuTriggerClick={rememberMenuTrigger} />
          </div>
        </div>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="bg-card fixed inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-max(1rem,env(safe-area-inset-top)))] flex-col rounded-t-3xl border-t pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] outline-none lg:hidden"
            onCloseAutoFocus={(event) => {
              const trigger = menuTriggerRef.current;
              if (trigger?.getClientRects().length) {
                event.preventDefault();
                trigger.focus();
              }
            }}
          >
            <AdminMoreSheet audience={audience} includeTabLinks={includeTabLinks} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </DashboardAudienceProvider>
  );
}
