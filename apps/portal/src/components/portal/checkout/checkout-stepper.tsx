import { Check } from "lucide-react";

/** Step 2 of 3: Slot → Details → Done. A filled progress bar plus large touch targets. */
export function CheckoutStepper() {
  return (
    <div className="mt-6 mb-2">
      <ol className="flex items-center gap-3 text-sm">
        <Step n="✓" label="Slot" done />
        <Step n={2} label="Details" active />
        <Step n={3} label="Done" />
      </ol>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Checkout progress"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={2}
        aria-valuetext="Step 2 of 3: Details"
      >
        <div className="h-full w-2/3 rounded-full bg-primary" />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Step 2 of 3 · Details</p>
    </div>
  );
}

function Step({ n, label, active, done }: { n: string | number; label: string; active?: boolean; done?: boolean }) {
  return (
    <li
      aria-current={active ? "step" : undefined}
      className={`flex min-h-11 items-center gap-2 ${active || done ? "font-semibold" : "text-muted-foreground"}`}
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          done
            ? "bg-primary text-primary-foreground"
            : active
            ? "bg-accent text-accent-foreground"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {done ? <Check className="h-5 w-5" /> : n}
      </span>
      {label}
    </li>
  );
}
