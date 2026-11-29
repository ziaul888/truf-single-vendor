import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function GroundDetailFrame({ breadcrumb, gallery, heading, picker, details, className }: {
  breadcrumb: ReactNode;
  gallery?: ReactNode;
  heading: ReactNode;
  picker: ReactNode;
  details: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("portal-safe-x mx-auto max-w-7xl py-4 sm:px-6 sm:py-8 lg:px-8", className)}>
      {breadcrumb}
      <div className="grid min-w-0 grid-cols-1 gap-x-10 gap-y-4 sm:gap-y-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* On phones the photo sits behind the heading; md:contents restores the plain grid above it. */}
        {gallery ? (
          <div className="relative min-w-0 max-md:isolate max-md:overflow-hidden max-md:rounded-2xl md:contents">
            <div className="absolute inset-0 min-w-0 md:static md:order-first md:col-span-full lg:row-start-1">{gallery}</div>
            <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-sidebar/20 to-sidebar/80 md:hidden" />
            <div className="relative min-w-0 px-4 pb-4 pt-28 md:p-0 lg:col-start-1 lg:row-start-2">
              {heading}
            </div>
          </div>
        ) : (
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">{heading}</div>
        )}
        <aside className={cn("min-w-0 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:self-start", gallery ? "lg:row-start-2" : "lg:row-start-1")}>
          {picker}
        </aside>
        <div className={cn("min-w-0 lg:col-start-1", gallery ? "lg:row-start-3" : "lg:row-start-2")}>
          {details}
        </div>
      </div>
    </div>
  );
}
