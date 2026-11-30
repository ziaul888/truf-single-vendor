import { LoaderCircle } from "lucide-react";

export default function GroundDetailLoading() {
  return (
    <div data-ground-detail className="grid min-h-[60dvh] place-items-center">
      <p role="status" className="ground-detail-loader flex items-center gap-3 text-sm font-medium text-muted-foreground">
        <LoaderCircle aria-hidden className="size-6 text-primary motion-safe:animate-spin" />
        Loading ground details…
      </p>
    </div>
  );
}
