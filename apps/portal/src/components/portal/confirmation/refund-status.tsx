import type { PaymentMethod, PublicBooking } from "@/types/booking";
import { takaLabel } from "../checkout/checkout-totals";

export const PAYMENT_METHOD_NAME: Record<PaymentMethod, string> = {
  card: "card", cash: "cash", bank_transfer: "bank transfer", bkash: "bKash", nagad: "Nagad",
};

const refundLabels = {
  pending: "Refund pending",
  sent: "Refund sent",
  issued: "Refund issued",
  recorded: "Refund recorded",
} as const;

export function RefundStatus({ booking }: { booking: PublicBooking }) {
  if (booking.status !== "cancelled" || !booking.cancellation) return null;
  const { collected, refunds } = booking.cancellation;
  return (
    <div className="mt-2 space-y-1 text-xs text-muted-foreground">
      {refunds.map(({ amount, method, status }) => (
        <p key={`${method}-${status}`}>
          {refundLabels[status]} · {takaLabel(amount)} via {PAYMENT_METHOD_NAME[method]}
          {status === "recorded" && " · Delivery status unavailable"}
        </p>
      ))}
      {collected.length > 0 && <p>No refund issued for {takaLabel(collected.reduce((sum, line) => sum + line.amount, 0))} collected.</p>}
      {!refunds.length && !collected.length && <p>No payment to refund.</p>}
    </div>
  );
}
