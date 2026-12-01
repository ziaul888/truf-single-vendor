"use client";

import { useEffect, useRef, useState } from "react";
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
  const mainRef = useRef<HTMLElement>(null);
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

  return (
    <DashboardAudienceProvider audience={audience}>
      <DashboardAccent endpoint={appearanceEndpoint} id={tenant?.status === "suspended" ? undefined : tenant?.id} />
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        {/* The tab bar steps aside while a page shows its own MobileActionBar. */}
        <div className={cn("bg-background flex h-dvh overflow-hidden has-[[data-mobile-action-bar]]:[&_[data-tab-bar]]:hidden", styles.shell)}>
          <div className="hidden lg:block">
            <Sidebar collapsed={collapsed} onCollapse={setCollapsed} audience={audience} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <Topbar audience={audience} />
            <main ref={mainRef} className={cn("relative flex-1 overflow-y-auto py-4 md:py-6", styles.content)}>
              {audience === "owner" ? <TenantDashboardContent>{children}</TenantDashboardContent> : children}
            </main>
            <AdminTabBar moreOpen={mobileOpen} />
          </div>
        </div>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 z-50 outline-none lg:hidden"
          >
            <Dialog.Title className="sr-only">More</Dialog.Title>
            <div className="rounded-t-3xl border-t bg-card px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-muted-foreground/30" />
              <AdminMoreSheet audience={audience} />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </DashboardAudienceProvider>
  );
}
