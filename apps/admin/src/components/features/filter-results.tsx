import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";

export function FilterResults({
  updating,
  children,
  className,
}: {
  updating: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-updating={updating}
      className="relative isolate min-w-0 data-[updating=true]:min-h-16"
    >
      <div aria-busy={updating} inert={updating || undefined} className={className}>
        {children}
      </div>
      {updating && (
        <div className="bg-background/65 absolute inset-0 z-20 rounded-lg">
          <div className="sticky top-4 flex justify-center pt-4">
            <div
              role="status"
              className="bg-card text-card-foreground inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium shadow-sm"
            >
              <Loader2 aria-hidden className="text-primary size-4 motion-safe:animate-spin" />
              Loading results…
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
