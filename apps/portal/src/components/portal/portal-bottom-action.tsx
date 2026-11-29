import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PortalBottomAction({ children, mobileOnly = false }: { children: ReactNode; mobileOnly?: boolean }) {
  return (
    <div
      data-mobile-cta
      className={cn(
        "max-lg:portal-safe-x max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:bg-card max-lg:pb-[env(safe-area-inset-bottom)]",
        mobileOnly && "lg:hidden",
      )}
    >
      <div className="max-lg:mx-auto max-lg:flex max-lg:min-h-(--portal-action-height) max-lg:max-w-xl max-lg:items-center max-lg:gap-3 max-lg:py-2">
        {children}
      </div>
    </div>
  );
}
